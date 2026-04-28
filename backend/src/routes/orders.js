const express = require('express');
const crypto = require('crypto');
const { pool } = require('../db');
const { config } = require('../config');
const { getTemporalClient } = require('../temporal/client');
const { orderWorkflow } = require('../temporal/workflows');
const { verifyToken, verifyAdmin, optionalAuth } = require('../middleware/auth');
const { broadcast } = require('../websockets/orderBroadcaster');
const { applyDiscount } = require('./discounts');
const { submitReview } = require('./reviews');

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const VALID_STATUSES = ['PLACED', 'ACCEPTED', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'COMPLETED', 'DELIVERED', 'CANCELLED'];

const ORDER_SELECT = `
  o.id,
  o.customer_id AS "customerId",
  o.order_type AS "orderType",
  o.table_number AS "tableNumber",
  o.customer_name AS "customerName",
  o.phone,
  o.delivery_address AS "deliveryAddress",
  o.status,
  o.payment_status AS "paymentStatus",
  o.payment_method AS "paymentMethod",
  COALESCE(o.subtotal, 0) AS subtotal,
  COALESCE(o.gst, 0) AS gst,
  COALESCE(o.service_charge, 0) AS "serviceCharge",
  COALESCE(o.delivery_charge, 0) AS "deliveryCharge",
  COALESCE(o.discount, 0) AS discount,
  o.total_amount AS total,
  o.estimated_time AS "estimatedTime",
  o.special_instructions AS "specialInstructions",
  o.created_at AS "createdAt",
  o.updated_at AS "updatedAt",
  o.completed_at AS "completedAt"
`;

function validateOrderPayload(payload) {
  if (!payload) return 'Missing body';
  if (!payload.orderType) return 'orderType is required';
  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return 'items must be a non-empty array';
  }
  for (const item of payload.items) {
    if (!item.itemId || !item.name) return 'Each item requires itemId and name';
    if (typeof item.price !== 'number') return 'price must be a number';
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      return 'quantity must be a positive integer';
    }
  }
  return null;
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders — list orders
// ─────────────────────────────────────────────────────────────────────────────

router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { status, orderType, limit = 50, offset = 0 } = req.query;
    const conditions = [];
    const params = [];

    // Customers only see their own orders; admins see all
    if (req.user && req.user.userType === 'customer') {
      params.push(req.user.userId);
      conditions.push(`o.customer_id = $${params.length}`);
    }

    if (status) {
      params.push(status.toUpperCase());
      conditions.push(`o.status = $${params.length}`);
    }
    if (orderType) {
      params.push(orderType);
      conditions.push(`o.order_type ILIKE $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    params.push(Number(limit), Number(offset));

    const result = await pool.query(
      `SELECT ${ORDER_SELECT},
              COALESCE(json_agg(
                json_build_object(
                  'id', oi.id, 'itemId', oi.item_id, 'name', oi.name,
                  'price', oi.price, 'quantity', oi.quantity, 'isVeg', oi.is_veg
                ) ORDER BY oi.id
              ) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       ${where}
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/stats — dashboard KPIs (admin)
// ─────────────────────────────────────────────────────────────────────────────

router.get('/stats', async (req, res, next) => {
  try {
    const [todayResult, allTimeResult, monthResult] = await Promise.all([
      pool.query(`
        SELECT
          COUNT(*)::int AS today_count,
          COALESCE(SUM(total_amount), 0)::int AS today_total,
          COUNT(*) FILTER (WHERE order_type = 'Dine In')::int AS dine_in_count,
          COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Dine In'), 0)::int AS dine_in_total,
          COUNT(*) FILTER (WHERE order_type = 'Delivery')::int AS delivery_count,
          COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Delivery'), 0)::int AS delivery_total,
          COUNT(*) FILTER (WHERE order_type = 'Pickup')::int AS pickup_count,
          COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Pickup'), 0)::int AS pickup_total,
          COUNT(*) FILTER (WHERE order_type = 'Quick Bill')::int AS quick_bill_count,
          COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Quick Bill'), 0)::int AS quick_bill_total,
          COUNT(*) FILTER (WHERE status = 'PLACED')::int AS pending_count,
          COUNT(*) FILTER (WHERE status = 'COMPLETED')::int AS completed_count,
          COUNT(*) FILTER (WHERE status = 'CANCELLED')::int AS cancelled_count
        FROM orders WHERE created_at >= CURRENT_DATE`),
      pool.query(`
        SELECT COUNT(*)::int AS total_count,
               COALESCE(SUM(total_amount), 0)::int AS total_amount
        FROM orders WHERE status = 'COMPLETED'`),
      pool.query(`
        SELECT COUNT(*)::int AS month_count,
               COALESCE(SUM(total_amount), 0)::int AS month_total
        FROM orders WHERE date_trunc('month', created_at) = date_trunc('month', NOW())`),
    ]);

    res.json({
      today: todayResult.rows[0],
      allTime: allTimeResult.rows[0],
      thisMonth: monthResult.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders — create order (starts Temporal workflow)
// ─────────────────────────────────────────────────────────────────────────────

router.post('/', optionalAuth, async (req, res, next) => {
  const validationError = validateOrderPayload(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const orderId = req.body.orderId || crypto.randomUUID();

  // Normalize order type from mobile format to DB format
  const orderTypeMap = {
    dinein: 'Dine In',
    'dine in': 'Dine In',
    dineIn: 'Dine In',
    delivery: 'Delivery',
    pickup: 'Pickup',
    'quick bill': 'Quick Bill',
    quickbill: 'Quick Bill',
    quickBill: 'Quick Bill',
  };
  const rawType = req.body.orderType || '';
  const orderType = orderTypeMap[rawType.toLowerCase().replace(/_/g, '')] ||
                    orderTypeMap[rawType] ||
                    rawType;

  const payload = {
    orderId,
    orderType,
    tableNumber: req.body.tableNumber || null,
    customerName: req.body.customerName || null,
    phone: req.body.phone || null,
    deliveryAddress: req.body.deliveryAddress || null,
    items: req.body.items,
    customerId: (req.user && req.user.userType === 'customer' ? req.user.userId : null) ||
                req.body.customerId || null,
    specialInstructions: req.body.specialInstructions || null,
    paymentMethod: (req.body.paymentMethod || 'CARD').toUpperCase(),
    discount: req.body.discount || 0,
    deliveryAddressId: req.body.deliveryAddressId || null,
    deliveryCharge: req.body.deliveryCharge || 0,
  };

  try {
    const client = await getTemporalClient();
    try {
      await client.start(orderWorkflow, {
        taskQueue: config.temporal.taskQueue,
        workflowId: orderId,
        args: [payload],
      });
    } catch (e) {
      if (e.constructor.name !== 'WorkflowExecutionAlreadyStartedError') throw e;
    }

    return res.status(201).json({ orderId });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/:id — get single order
// ─────────────────────────────────────────────────────────────────────────────

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const orderResult = await pool.query(
      `SELECT ${ORDER_SELECT} FROM orders o WHERE o.id = $1`,
      [req.params.id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = orderResult.rows[0];

    // Customers can only view their own orders
    if (req.user && req.user.userType === 'customer' &&
        order.customerId && order.customerId !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const itemsResult = await pool.query(
      `SELECT id, order_id AS "orderId", item_id AS "itemId",
              name, price, quantity, is_veg AS "isVeg"
       FROM order_items WHERE order_id = $1 ORDER BY id ASC`,
      [req.params.id]
    );

    order.items = itemsResult.rows;
    res.json({ data: order });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/:id/status — get status (mobile app polling)
// ─────────────────────────────────────────────────────────────────────────────

router.get('/:id/status', optionalAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id AS "orderId", status, estimated_time AS "estimatedTimeRemaining",
              updated_at AS "statusUpdatedAt"
       FROM orders WHERE id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({
      data: {
        ...result.rows[0],
        message: getStatusMessage(result.rows[0].status),
      },
    });
  } catch (err) {
    next(err);
  }
});

function getStatusMessage(status) {
  const messages = {
    PLACED: 'Order placed, waiting for confirmation',
    ACCEPTED: 'Order confirmed!',
    CONFIRMED: 'Order confirmed!',
    PREPARING: 'Your food is being prepared',
    READY: 'Your order is ready!',
    OUT_FOR_DELIVERY: 'Driver is on the way',
    COMPLETED: 'Order completed. Enjoy your meal!',
    DELIVERED: 'Order delivered. Enjoy your meal!',
    CANCELLED: 'Order cancelled',
  };
  return messages[status] || status;
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/:id/cancel — cancel order
// ─────────────────────────────────────────────────────────────────────────────

router.post('/:id/cancel', optionalAuth, async (req, res, next) => {
  try {
    const { reason } = req.body;

    const orderResult = await pool.query(
      'SELECT id, status, customer_id AS "customerId" FROM orders WHERE id = $1',
      [req.params.id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = orderResult.rows[0];

    // Customers can only cancel their own orders
    if (req.user && req.user.userType === 'customer' &&
        order.customerId && order.customerId !== req.user.userId) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const cancellableStatuses = ['PLACED', 'ACCEPTED', 'CONFIRMED'];
    if (!cancellableStatuses.includes(order.status)) {
      return res.status(400).json({
        message: `Cannot cancel order with status: ${order.status}`,
        errorCode: 'CANNOT_CANCEL',
      });
    }

    await pool.query(
      `UPDATE orders SET status = 'CANCELLED', updated_at = NOW(),
       special_instructions = COALESCE(NULLIF($1,''), special_instructions)
       WHERE id = $2`,
      [reason || null, req.params.id]
    );

    // Signal temporal workflow
    try {
      const client = await getTemporalClient();
      const handle = client.getHandle(req.params.id);
      await handle.signal('setStatus', 'CANCELLED');
    } catch (_) {}

    broadcast(req.params.id, {
      orderId: req.params.id,
      status: 'CANCELLED',
      timestamp: new Date().toISOString(),
    });

    res.json({ message: 'Order cancelled', orderId: req.params.id, status: 'CANCELLED' });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/:id/receipt
// ─────────────────────────────────────────────────────────────────────────────

router.get('/:id/receipt', optionalAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT o.id, o.order_type AS "orderType", o.customer_name AS "customerName",
              o.total_amount AS total, o.created_at AS "createdAt", o.status,
              o.payment_method AS "paymentMethod", o.payment_status AS "paymentStatus"
       FROM orders o WHERE o.id = $1`,
      [req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Receipt URL would point to a PDF endpoint in production
    const receiptUrl = `/api/orders/${req.params.id}/receipt/pdf`;
    res.json({ data: { receiptUrl, order: result.rows[0] } });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/:id/apply-discount
// ─────────────────────────────────────────────────────────────────────────────

router.post('/:id/apply-discount', verifyToken, applyDiscount);

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/:id/review
// ─────────────────────────────────────────────────────────────────────────────

router.post('/:orderId/review', verifyToken, submitReview);

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/:id/status — admin updates status, signals workflow
// ─────────────────────────────────────────────────────────────────────────────

router.post('/:id/status', async (req, res, next) => {
  const { id: orderId } = req.params;
  const newStatus = req.body.status;

  if (!newStatus) return res.status(400).json({ error: 'status is required' });
  if (!VALID_STATUSES.includes(newStatus)) {
    return res.status(400).json({ error: `Invalid status. Valid: ${VALID_STATUSES.join(', ')}` });
  }

  try {
    const updateResult = await pool.query(
      `UPDATE orders
       SET status = $1, updated_at = NOW(),
           completed_at = CASE WHEN $1 IN ('COMPLETED','DELIVERED') THEN NOW() ELSE completed_at END
       WHERE id = $2
       RETURNING id, status`,
      [newStatus, orderId]
    );

    if (updateResult.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    // Signal temporal workflow
    try {
      const client = await getTemporalClient();
      const handle = client.getHandle(orderId);
      await handle.signal('setStatus', newStatus);
    } catch (_) {}

    // Broadcast to WebSocket clients watching this order
    broadcast(orderId, {
      orderId,
      status: newStatus,
      timestamp: new Date().toISOString(),
      message: getStatusMessage(newStatus),
    });

    // Create in-app notification for customer
    try {
      const orderInfo = await pool.query(
        'SELECT customer_id FROM orders WHERE id = $1',
        [orderId]
      );
      if (orderInfo.rows[0]?.customer_id) {
        await pool.query(
          `INSERT INTO notifications (customer_id, title, body, type, related_order_id)
           VALUES ($1, $2, $3, 'order_update', $4)`,
          [
            orderInfo.rows[0].customer_id,
            `Order ${newStatus.toLowerCase()}`,
            getStatusMessage(newStatus),
            orderId,
          ]
        ).catch(() => {}); // Notifications table may not exist yet
      }
    } catch (_) {}

    res.json({ orderId, status: newStatus, updated: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
