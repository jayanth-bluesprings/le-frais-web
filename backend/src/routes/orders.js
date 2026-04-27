const express = require('express');
const crypto = require('crypto');
const { pool } = require('../db');
const { config } = require('../config');
const { getTemporalClient } = require('../temporal/client');
const { orderWorkflow } = require('../temporal/workflows');

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// Validation
// ─────────────────────────────────────────────────────────────────────────────

function validateOrderPayload(payload) {
  if (!payload) return 'Missing body';
  if (!payload.orderType) return 'orderType is required';
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return 'items must be a non-empty array';
  }
  for (const item of payload.items) {
    if (!item.itemId || !item.name) return 'itemId and name are required';
    if (typeof item.price !== 'number') return 'price must be a number';
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      return 'quantity must be a positive integer';
    }
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders — list all orders (with optional filters)
// ─────────────────────────────────────────────────────────────────────────────

router.get('/', async (req, res) => {
  try {
    const { status, orderType, limit = 50, offset = 0 } = req.query;

    const conditions = [];
    const params = [];

    if (status) {
      params.push(status);
      conditions.push(`o.status = $${params.length}`);
    }
    if (orderType) {
      params.push(orderType);
      conditions.push(`o.order_type = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    params.push(Number(limit));
    params.push(Number(offset));

    const ordersResult = await pool.query(
      `SELECT o.id,
              o.order_type as "orderType",
              o.table_number as "tableNumber",
              o.customer_name as "customerName",
              o.phone,
              o.delivery_address as "deliveryAddress",
              o.status,
              o.total_amount as total,
              o.created_at as "createdAt",
              o.updated_at as "updatedAt",
              COALESCE(json_agg(
                json_build_object(
                  'id', oi.id,
                  'itemId', oi.item_id,
                  'name', oi.name,
                  'price', oi.price,
                  'quantity', oi.quantity,
                  'isVeg', oi.is_veg
                ) ORDER BY oi.id
              ) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       ${where}
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    return res.json({ data: ordersResult.rows });
  } catch (err) {
    console.error('GET /orders error:', err);
    return res.status(500).json({ error: 'Failed to fetch orders', details: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/stats — dashboard KPIs
// ─────────────────────────────────────────────────────────────────────────────

router.get('/stats', async (req, res) => {
  try {
    const todayResult = await pool.query(`
      SELECT 
        COUNT(*)::int                                                AS today_count,
        COALESCE(SUM(total_amount), 0)::int                         AS today_total,
        COUNT(*) FILTER (WHERE order_type = 'Dine In')::int         AS dine_in_count,
        COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Dine In'), 0)::int AS dine_in_total,
        COUNT(*) FILTER (WHERE order_type = 'Delivery')::int        AS delivery_count,
        COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Delivery'), 0)::int AS delivery_total,
        COUNT(*) FILTER (WHERE order_type = 'Pickup')::int          AS pickup_count,
        COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Pickup'), 0)::int AS pickup_total,
        COUNT(*) FILTER (WHERE order_type = 'Quick Bill')::int      AS quick_bill_count,
        COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Quick Bill'), 0)::int AS quick_bill_total,
        COUNT(*) FILTER (WHERE status = 'PLACED')::int              AS pending_count,
        COUNT(*) FILTER (WHERE status = 'COMPLETED')::int           AS completed_count,
        COUNT(*) FILTER (WHERE status = 'CANCELLED')::int           AS cancelled_count
      FROM orders
      WHERE created_at >= CURRENT_DATE
    `);

    const allTimeResult = await pool.query(`
      SELECT
        COUNT(*)::int                            AS total_count,
        COALESCE(SUM(total_amount), 0)::int      AS total_amount
      FROM orders
      WHERE status = 'COMPLETED'
    `);

    const monthResult = await pool.query(`
      SELECT
        COUNT(*)::int                            AS month_count,
        COALESCE(SUM(total_amount), 0)::int      AS month_total
      FROM orders
      WHERE date_trunc('month', created_at) = date_trunc('month', NOW())
    `);

    return res.json({
      today: todayResult.rows[0],
      allTime: allTimeResult.rows[0],
      thisMonth: monthResult.rows[0],
    });
  } catch (err) {
    console.error('GET /orders/stats error:', err);
    return res.status(500).json({ error: 'Failed to fetch stats', details: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders — create a new order (starts Temporal workflow)
// ─────────────────────────────────────────────────────────────────────────────

router.post('/', async (req, res) => {
  const error = validateOrderPayload(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  const orderId = req.body.orderId || crypto.randomUUID();
  const payload = {
    orderId,
    orderType: req.body.orderType,
    tableNumber: req.body.tableNumber || null,
    customerName: req.body.customerName || null,
    phone: req.body.phone || null,
    deliveryAddress: req.body.deliveryAddress || null,
    items: req.body.items,
    customerId: req.body.customerId || null,
    specialInstructions: req.body.specialInstructions || null,
    paymentMethod: req.body.paymentMethod || 'CARD',
    discount: req.body.discount || 0,
  };

  try {
    const client = await getTemporalClient();
    
    // Check if workflow is already running to avoid start error on duplicate KOT sync
    try {
      await client.start(orderWorkflow, {
        taskQueue: config.temporal.taskQueue,
        workflowId: orderId,
        args: [payload],
      });
    } catch (e) {
      if (e.constructor.name === 'WorkflowExecutionAlreadyStartedError') {
        // If already started, we just signal it (though our activities handle upsert)
        // Alternatively, we could signal 'updateOrder' if we had such a signal.
        // For now, since the activity handles ON CONFLICT, we can just ensure it advances.
      } else {
        throw e;
      }
    }

    return res.status(201).json({ orderId });
  } catch (err) {
    console.error('POST /orders error:', err);
    return res.status(500).json({ error: 'Failed to create order', details: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/:id — get a single order with its items
// ─────────────────────────────────────────────────────────────────────────────

router.get('/:id', async (req, res) => {
  try {
    const orderId = req.params.id;
    const orderResult = await pool.query(
      `SELECT 
        o.id,
        o.customer_id as "customerId",
        o.order_type as "orderType",
        o.table_number as "tableNumber",
        o.customer_name as "customerName",
        o.phone,
        o.delivery_address as "deliveryAddress",
        o.status,
        o.payment_status as "paymentStatus",
        o.payment_method as "paymentMethod",
        COALESCE(o.subtotal, 0) as subtotal,
        COALESCE(o.gst, 0) as gst,
        COALESCE(o.service_charge, 0) as "serviceCharge",
        COALESCE(o.delivery_charge, 0) as "deliveryCharge",
        COALESCE(o.discount, 0) as discount,
        o.total_amount as total,
        o.estimated_time as "estimatedTime",
        o.created_at as "createdAt",
        o.completed_at as "completedAt"
       FROM orders o WHERE o.id = $1`,
      [orderId],
    );
    
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const itemsResult = await pool.query(
      `SELECT 
        id,
        order_id as "orderId",
        item_id as "itemId",
        name,
        price,
        quantity,
        is_veg as "isVeg"
       FROM order_items WHERE order_id = $1 ORDER BY id ASC`,
      [orderId],
    );

    const order = orderResult.rows[0];
    order.items = itemsResult.rows;

    return res.json({ data: order });
  } catch (err) {
    console.error('GET /orders/:id error:', err);
    return res.status(500).json({ error: 'Failed to fetch order', details: err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/:id/status — signal the Temporal workflow to advance status
// ─────────────────────────────────────────────────────────────────────────────

router.post('/:id/status', async (req, res) => {
  const orderId = req.params.id;
  const newStatus = req.body.status;

  if (!newStatus) {
    return res.status(400).json({ error: 'status is required' });
  }

  // Valid statuses
  const validStatuses = ['PLACED', 'ACCEPTED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED'];
  if (!validStatuses.includes(newStatus)) {
    return res.status(400).json({ error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
  }

  try {
    // Update status in database directly (simpler and more reliable)
    const updateResult = await pool.query(
      `UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING id, status`,
      [newStatus, orderId]
    );

    if (updateResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Optionally signal Temporal workflow if it's still running
    try {
      const client = await getTemporalClient();
      const handle = client.getHandle(orderId);
      await handle.signal('setStatus', newStatus).catch(() => {
        // Silently ignore if workflow is not found or already completed
      });
    } catch (temporalErr) {
      // Temporal signal failed, but database was updated successfully
      console.warn('Failed to signal Temporal workflow:', temporalErr.message);
    }

    return res.json({ orderId, status: newStatus, updated: true });
  } catch (err) {
    console.error('POST /orders/:id/status error:', err);
    return res.status(500).json({ error: 'Failed to update order status', details: err.message });
  }
});

module.exports = router;
