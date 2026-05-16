const express = require('express');
const crypto = require('crypto');
const { pool } = require('../db');
const { config } = require('../config');
const { getTemporalClient } = require('../temporal/client');
const { orderWorkflow, reviewWorkflow, refundWorkflow } = require('../temporal/workflows');
const { createOrder: createOrderDirect } = require('../temporal/activities');
const { verifyToken, verifyAdmin, optionalAuth } = require('../middleware/auth');
const { broadcast } = require('../websockets/orderBroadcaster');
const { applyDiscount } = require('./discounts');
const { submitReview } = require('./reviews');
const { earnLoyaltyPoints } = require('./loyalty');

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

const VALID_STATUSES = ['PLACED', 'ACCEPTED', 'CONFIRMED', 'PREPARING', 'READY', 'OUT_FOR_DELIVERY', 'COMPLETED', 'DELIVERED', 'CANCELLED'];

const ORDER_SELECT = `
  o.id,
  o.order_number AS "orderNumber",
  o.customer_id AS "customerId",
  o.order_type AS "orderType",
  o.table_id AS "tableId",
  o.table_number AS "tableNumber",
  rt.table_name AS "tableName",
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
  o.cancellation_reason AS "cancellationReason",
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
       LEFT JOIN restaurant_tables rt ON rt.id = o.table_id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       ${where}
       GROUP BY o.id, rt.table_name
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
// Query params: period=today|week|month  OR  startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
// ─────────────────────────────────────────────────────────────────────────────

router.get('/stats', async (req, res, next) => {
  try {
    const { period = 'today', startDate: startParam, endDate: endParam } = req.query;

    // ── Resolve date range ──────────────────────────────────────────────────
    let start, end;
    const now = new Date();

    if (startParam && endParam) {
      start = new Date(startParam);
      start.setHours(0, 0, 0, 0);
      end = new Date(endParam);
      end.setHours(23, 59, 59, 999);
    } else {
      switch (period) {
        case 'week':
          start = new Date(now);
          start.setDate(now.getDate() - 6);
          start.setHours(0, 0, 0, 0);
          end = new Date(now);
          end.setHours(23, 59, 59, 999);
          break;
        case 'month':
          start = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
          end = new Date(now);
          end.setHours(23, 59, 59, 999);
          break;
        default: // 'today'
          start = new Date(now);
          start.setHours(0, 0, 0, 0);
          end = new Date(now);
          end.setHours(23, 59, 59, 999);
      }
    }

    // ── Previous period (for trend % comparison) ────────────────────────────
    const diffMs = end.getTime() - start.getTime();
    const prevEnd = new Date(start.getTime() - 1);
    const prevStart = new Date(prevEnd.getTime() - diffMs);

    // ── Determine grouping granularity ───────────────────────────────────────
    const isSingleDay = diffMs < 48 * 60 * 60 * 1000;
    const trendGroup = isSingleDay
      ? `DATE_TRUNC('hour', created_at)`
      : `DATE_TRUNC('day', created_at)::date`;

    const [periodResult, allTimeResult, prevResult, trendResult, paymentResult, topItemsResult] = await Promise.all([

      // Current period aggregates
      pool.query(`
        SELECT
          COUNT(*)::int                                                   AS period_count,
          COALESCE(SUM(total_amount), 0)::int                             AS period_total,
          COUNT(*) FILTER (WHERE order_type = 'Dine In')::int             AS dine_in_count,
          COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Dine In'), 0)::int  AS dine_in_total,
          COUNT(*) FILTER (WHERE order_type = 'Delivery')::int            AS delivery_count,
          COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Delivery'), 0)::int AS delivery_total,
          COUNT(*) FILTER (WHERE order_type = 'Pickup')::int              AS pickup_count,
          COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Pickup'), 0)::int   AS pickup_total,
          COUNT(*) FILTER (WHERE order_type = 'Quick Bill')::int          AS quick_bill_count,
          COALESCE(SUM(total_amount) FILTER (WHERE order_type = 'Quick Bill'), 0)::int AS quick_bill_total,
          COUNT(*) FILTER (WHERE status = 'PLACED')::int                  AS pending_count,
          COUNT(*) FILTER (WHERE status = 'COMPLETED')::int               AS completed_count,
          COUNT(*) FILTER (WHERE status = 'CANCELLED')::int               AS cancelled_count,
          COALESCE(SUM(total_amount) FILTER (WHERE status = 'CANCELLED'), 0)::int AS cancelled_total,
          COALESCE(AVG(CASE WHEN status != 'CANCELLED' AND total_amount > 0 THEN total_amount END), 0)::int AS avg_ticket
        FROM orders WHERE created_at BETWEEN $1 AND $2
      `, [start, end]),

      // All-time totals
      pool.query(`
        SELECT COUNT(*)::int AS total_count,
               COALESCE(SUM(total_amount), 0)::int AS total_amount
        FROM orders WHERE status = 'COMPLETED'
      `),

      // Previous period totals (for trend %)
      pool.query(`
        SELECT
          COALESCE(SUM(total_amount), 0)::int AS prev_total,
          COUNT(*)::int                        AS prev_count
        FROM orders WHERE created_at BETWEEN $1 AND $2
      `, [prevStart, prevEnd]),

      // Daily / hourly trend series
      pool.query(`
        SELECT
          ${trendGroup} AS period,
          COALESCE(SUM(total_amount), 0)::int AS sales,
          COUNT(*)::int                        AS orders
        FROM orders
        WHERE created_at BETWEEN $1 AND $2
          AND status != 'CANCELLED'
        GROUP BY ${trendGroup}
        ORDER BY ${trendGroup} ASC
      `, [start, end]),

      // Payment method breakdown
      pool.query(`
        SELECT
          COALESCE(NULLIF(TRIM(payment_method), ''), 'Other') AS mode,
          COALESCE(SUM(total_amount), 0)::int                  AS amount,
          COUNT(*)::int                                         AS count
        FROM orders
        WHERE created_at BETWEEN $1 AND $2
          AND status != 'CANCELLED'
        GROUP BY payment_method
        ORDER BY amount DESC
        LIMIT 6
      `, [start, end]),

      // Top items by quantity sold
      pool.query(`
        SELECT oi.name, SUM(oi.quantity)::int AS qty
        FROM order_items oi
        JOIN orders o ON o.id = oi.order_id
        WHERE o.created_at BETWEEN $1 AND $2
          AND o.status != 'CANCELLED'
        GROUP BY oi.name
        ORDER BY qty DESC
        LIMIT 5
      `, [start, end]),
    ]);

    const p  = periodResult.rows[0];
    const pr = prevResult.rows[0];

    // ── Compute trend percentages ───────────────────────────────────────────
    const calcTrend = (curr, prev) =>
      prev > 0 ? Math.round(((curr - prev) / prev) * 100) : (curr > 0 ? 100 : 0);

    const salesTrend = calcTrend(p.period_total, pr.prev_total);
    const countTrend = calcTrend(p.period_count, pr.prev_count);

    // ── Build today-compatible payload ──────────────────────────────────────
    const todayCompat = {
      today_count:       p.period_count,
      today_total:       p.period_total,
      dine_in_count:     p.dine_in_count,
      dine_in_total:     p.dine_in_total,
      delivery_count:    p.delivery_count,
      delivery_total:    p.delivery_total,
      pickup_count:      p.pickup_count,
      pickup_total:      p.pickup_total,
      quick_bill_count:  p.quick_bill_count,
      quick_bill_total:  p.quick_bill_total,
      pending_count:     p.pending_count,
      completed_count:   p.completed_count,
      cancelled_count:   p.cancelled_count,
      cancelled_total:   p.cancelled_total,
      avg_ticket:        p.avg_ticket,
    };

    res.json({
      period: { start: start.toISOString(), end: end.toISOString(), isSingleDay },
      today:   todayCompat,
      allTime: allTimeResult.rows[0],
      trend:   trendResult.rows.map((r) => ({
        period: r.period,
        sales:  r.sales,
        orders: r.orders,
      })),
      payments: paymentResult.rows,
      topItems: topItemsResult.rows,
      meta: {
        salesTrend,
        countTrend,
        prevTotal: pr.prev_total,
        prevCount: pr.prev_count,
      },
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
    dine_in: 'Dine In',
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
    tableId: req.body.tableId || req.body.table_id || null,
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
    if (config.temporal.disabled) {
      // Temporal not configured — run the DB activity directly
      const result = await createOrderDirect(payload);
      return res.status(201).json({ orderId, orderNumber: result.orderNumber });
    }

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

    // Workflow is async — try to read back the order_number if the row already exists
    const { rows } = await pool.query(
      'SELECT order_number AS "orderNumber" FROM orders WHERE id = $1',
      [orderId]
    ).catch(() => ({ rows: [] }));
    return res.status(201).json({ orderId, orderNumber: rows[0]?.orderNumber ?? null });
  } catch (err) {
    // Temporal connection error at runtime — fall back to direct insert
    if (!config.temporal.disabled && err.code === 'UNAVAILABLE') {
      try {
        const result = await createOrderDirect(payload);
        return res.status(201).json({ orderId, orderNumber: result.orderNumber });
      } catch (dbErr) { return next(dbErr); }
    }
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/orders/:id — get single order
// ─────────────────────────────────────────────────────────────────────────────

router.get('/:id', optionalAuth, async (req, res, next) => {
  try {
    const orderResult = await pool.query(
      `SELECT ${ORDER_SELECT}
       FROM orders o
       LEFT JOIN restaurant_tables rt ON rt.id = o.table_id
       WHERE o.id = $1`,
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
      `SELECT id, status, payment_status AS "paymentStatus", total_amount AS "totalAmount",
              customer_id AS "customerId"
       FROM orders WHERE id = $1`,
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
      const isPreparing = ['PREPARING', 'READY', 'OUT_FOR_DELIVERY'].includes(order.status);
      return res.status(400).json({
        message: isPreparing
          ? 'Your order is already being prepared and cannot be cancelled.'
          : `Cannot cancel order with status: ${order.status}`,
        errorCode: 'CANNOT_CANCEL',
      });
    }

    // Cancel the order, storing reason in its own column (not special_instructions)
    await pool.query(
      `UPDATE orders SET status = 'CANCELLED', cancellation_reason = $1, updated_at = NOW()
       WHERE id = $2`,
      [reason || null, req.params.id]
    );

    // Signal temporal workflow
    try {
      const client = await getTemporalClient();
      await client.getHandle(req.params.id).signal('setStatus', 'CANCELLED');
    } catch (_) {}

    // Auto-initiate refund if customer has already paid
    let refundInitiated = false;
    let refundId = null;

    if (order.paymentStatus === 'paid') {
      try {
        // Look for a formal payment record (may not exist for mock/cash payments)
        const { rows: [paymentRow] } = await pool.query(
          `SELECT id FROM payments WHERE order_id = $1 AND status = 'completed' LIMIT 1`,
          [req.params.id]
        );
        const paymentId = paymentRow?.id || null;

        // Create refund record for the full order amount
        const { rows: [refundRow] } = await pool.query(
          `INSERT INTO refunds (order_id, payment_id, amount_cents, reason, status)
           VALUES ($1, $2, $3, $4, 'pending')
           RETURNING id`,
          [req.params.id, paymentId, order.totalAmount, reason || 'Customer cancelled order']
        );
        refundId = refundRow.id;

        // Mark order as refunding
        await pool.query(
          `UPDATE orders SET payment_status = 'REFUNDING', updated_at = NOW() WHERE id = $1`,
          [req.params.id]
        );

        // Start Temporal refund workflow
        try {
          const client = await getTemporalClient();
          await client.start(refundWorkflow, {
            taskQueue: config.temporal.taskQueue,
            workflowId: `refund-${refundId}`,
            args: [req.params.id, paymentId, order.totalAmount, reason || 'Customer cancelled order'],
          });
        } catch (_) {}

        refundInitiated = true;
      } catch (refundErr) {
        // Refund initiation failed — order is still cancelled, log for manual review
        console.error(`[cancel] refund initiation failed for order ${req.params.id}:`, refundErr.message);
      }
    }

    broadcast(req.params.id, {
      orderId: req.params.id,
      status: 'CANCELLED',
      paymentStatus: refundInitiated ? 'REFUNDING' : order.paymentStatus,
      timestamp: new Date().toISOString(),
    });

    res.json({
      message: refundInitiated
        ? 'Order cancelled. Your refund has been initiated and will be processed shortly.'
        : 'Order cancelled',
      orderId: req.params.id,
      status: 'CANCELLED',
      refundInitiated,
      refundId,
    });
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
// POST /api/orders/:id/payment/:method
// Handles cash-confirm, upi-confirm, card-confirm, etc. from the mobile app.
// Records payment and marks order COMPLETED if it isn't already.
// ─────────────────────────────────────────────────────────────────────────────

router.post('/:id/payment/:method', optionalAuth, async (req, res, next) => {
  try {
    const { id: orderId } = req.params;
    const paymentMethod = req.params.method.replace(/-confirm$/i, '').toUpperCase();

    const result = await pool.query(
      'SELECT id, status, customer_id AS "customerId" FROM orders WHERE id = $1',
      [orderId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const { status: currentStatus, customerId } = result.rows[0];
    const COMPLETABLE = ['PLACED', 'ACCEPTED', 'CONFIRMED', 'PREPARING', 'READY'];
    const shouldComplete = COMPLETABLE.includes(currentStatus);

    if (shouldComplete) {
      await pool.query(
        `UPDATE orders
         SET payment_status = 'paid',
             payment_method  = $1,
             status          = 'COMPLETED',
             completed_at    = NOW(),
             updated_at      = NOW()
         WHERE id = $2`,
        [paymentMethod, orderId]
      );

      try {
        const client = await getTemporalClient();
        await client.getHandle(orderId).signal('setStatus', 'COMPLETED');
      } catch (_) {}

      broadcast(orderId, {
        orderId,
        status: 'COMPLETED',
        timestamp: new Date().toISOString(),
        message: getStatusMessage('COMPLETED'),
      });

      // Earn loyalty points for the completed order
      if (customerId) {
        try {
          const orderForPoints = await pool.query(
            'SELECT total_amount FROM orders WHERE id = $1',
            [orderId]
          );
          if (orderForPoints.rows.length > 0) {
            await earnLoyaltyPoints(
              customerId,
              orderId,
              Number(orderForPoints.rows[0].total_amount)
            );
          }
        } catch (_) {}
      }

      // Start review workflow so the customer can rate their order within 30 days
      if (customerId) {
        try {
          const client = await getTemporalClient();
          await client.start(reviewWorkflow, {
            taskQueue: config.temporal.taskQueue,
            workflowId: `review-${orderId}`,
            args: [orderId, customerId],
          });
        } catch (_) {}
      }
    } else {
      await pool.query(
        `UPDATE orders
         SET payment_status = 'paid',
             payment_method  = $1,
             updated_at      = NOW()
         WHERE id = $2`,
        [paymentMethod, orderId]
      );
    }

    res.json({
      success:       true,
      orderId,
      paymentMethod,
      paymentStatus: 'paid',
      orderStatus:   shouldComplete ? 'COMPLETED' : currentStatus,
    });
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
    // Signal Temporal FIRST so the signal is buffered in the workflow queue even if the
    // order row doesn't exist in the DB yet (race with the createOrder Temporal activity).
    try {
      const client = await getTemporalClient();
      await client.getHandle(orderId).signal('setStatus', newStatus);
    } catch (_) {}

    const updateResult = await pool.query(
      `UPDATE orders
       SET status = $1, updated_at = NOW(),
           completed_at = CASE WHEN $1 IN ('COMPLETED','DELIVERED') THEN NOW() ELSE completed_at END
       WHERE id = $2
       RETURNING id, status`,
      [newStatus, orderId]
    );

    if (updateResult.rows.length === 0) {
      // Row not in DB yet — Temporal will create it and then process the signal above.
      return res.json({ orderId, status: newStatus, updated: false });
    }

    // Auto-book delivery when restaurant accepts a delivery order
    if (newStatus === 'ACCEPTED') {
      const deliveryInfo = await pool.query(
        `SELECT o.order_type, o.order_number, da.full_address, da.latitude, da.longitude
         FROM orders o
         LEFT JOIN delivery_addresses da ON da.id = o.delivery_address_id
         WHERE o.id = $1`,
        [orderId]
      );
      const info = deliveryInfo.rows[0];
      if (info?.order_type === 'Delivery' || info?.order_type === 'delivery') {
        try {
          const { bookDelivery } = require('../services/deliveryBooking');
          const booking = await bookDelivery({
            orderId,
            orderNumber: info.order_number,
            deliveryAddress: info.full_address || '',
            deliveryLat: info.latitude,
            deliveryLon: info.longitude,
          });
          // Store booking reference
          await pool.query(
            `UPDATE orders SET special_instructions = COALESCE(special_instructions, '') || $1 WHERE id = $2`,
            [`\n[Delivery booking: ${booking.bookingId} via ${booking.provider}]`, orderId]
          );
        } catch (err) {
          console.error('Delivery booking failed:', err.message);
          // Non-fatal — order proceeds even if booking fails
        }
      }
    }

    // Broadcast to WebSocket clients watching this order
    broadcast(orderId, {
      orderId,
      status: newStatus,
      timestamp: new Date().toISOString(),
      message: getStatusMessage(newStatus),
    });

    // Notify customer and start review workflow on completion
    try {
      const orderInfo = await pool.query(
        'SELECT customer_id FROM orders WHERE id = $1',
        [orderId]
      );
      const customerId = orderInfo.rows[0]?.customer_id;

      if (customerId) {
        // In-app notification
        await pool.query(
          `INSERT INTO notifications (customer_id, title, body, type, related_order_id)
           VALUES ($1, $2, $3, 'order_update', $4)`,
          [customerId, `Order ${newStatus.toLowerCase()}`, getStatusMessage(newStatus), orderId]
        ).catch(() => {});

        // Start review workflow when order finishes
        if (['COMPLETED', 'DELIVERED'].includes(newStatus)) {
          const client = await getTemporalClient();
          await client.start(reviewWorkflow, {
            taskQueue: config.temporal.taskQueue,
            workflowId: `review-${orderId}`,
            args: [orderId, customerId],
          }).catch(() => {});
        }
      }
    } catch (_) {}

    res.json({ orderId, status: newStatus, updated: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
