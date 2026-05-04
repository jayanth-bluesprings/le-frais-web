const { randomUUID } = require('crypto');
const { Router } = require('express');
const { pool } = require('../db');
const { verifyToken } = require('../middleware/auth');
const { config } = require('../config');
const { broadcast } = require('../websockets/orderBroadcaster');
const { getTemporalClient } = require('../temporal/client');
const { paymentWorkflow } = require('../temporal/workflows');

const router = Router();

// ── Initiate Payment ───────────────────────────────────────────────────────

router.post('/initiate', verifyToken, async (req, res, next) => {
  try {
    const { orderId, amount, paymentMethod } = req.body;

    if (!orderId || !amount || !paymentMethod) {
      return res.status(400).json({ message: 'orderId, amount, and paymentMethod are required' });
    }

    const orderResult = await pool.query(
      `SELECT id, total_amount, payment_status, status FROM orders WHERE id = $1`,
      [orderId]
    );
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = orderResult.rows[0];
    if (order.payment_status === 'COMPLETED') {
      return res.status(400).json({ message: 'Order already paid', errorCode: 'ALREADY_PAID' });
    }

    const paymentId = randomUUID();
    const amountCents = Math.round(amount);

    // Create payment record
    await pool.query(
      `INSERT INTO payments (id, order_id, customer_id, amount_cents, payment_method, payment_gateway, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
      [paymentId, orderId, req.user.userId, amountCents, paymentMethod, config.payment.gateway]
    );

    await pool.query(
      `UPDATE orders SET payment_method = $1, payment_status = 'PROCESSING', updated_at = NOW() WHERE id = $2`,
      [paymentMethod.toUpperCase(), orderId]
    );

    // Start paymentWorkflow to orchestrate the payment lifecycle
    try {
      const client = await getTemporalClient();
      await client.start(paymentWorkflow, {
        taskQueue: config.temporal.taskQueue,
        workflowId: `payment-${orderId}`,
        args: [orderId, req.user.userId, amountCents, config.payment.gateway],
      });
    } catch (_) {}

    const gatewayResponse = {
      paymentId,
      orderId,
      amount: amountCents,
      paymentMethod,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    res.json({ data: gatewayResponse });
  } catch (err) {
    next(err);
  }
});

// ── Verify / Confirm Payment ───────────────────────────────────────────────

router.post('/verify', verifyToken, async (req, res, next) => {
  try {
    const { paymentId, transactionId, orderId } = req.body;

    if (!paymentId) {
      return res.status(400).json({ message: 'paymentId is required' });
    }

    const paymentResult = await pool.query(
      `SELECT * FROM payments WHERE id = $1`,
      [paymentId]
    );
    if (paymentResult.rows.length === 0) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    const payment = paymentResult.rows[0];
    const resolvedOrderId = orderId || payment.order_id;

    // Update payment record
    await pool.query(
      `UPDATE payments
       SET status = 'completed', payment_gateway_id = $1, updated_at = NOW()
       WHERE id = $2`,
      [transactionId || `mock_${Date.now()}`, paymentId]
    );

    // Update order
    await pool.query(
      `UPDATE orders
       SET payment_status = 'COMPLETED', status = 'ACCEPTED', updated_at = NOW()
       WHERE id = $1`,
      [resolvedOrderId]
    );

    // Signal paymentWorkflow that payment succeeded
    try {
      const client = await getTemporalClient();
      await client.getHandle(`payment-${resolvedOrderId}`)
        .signal('paymentConfirmed', { transactionId: transactionId || `mock_${Date.now()}` });
    } catch (_) {}

    broadcast(resolvedOrderId, {
      orderId: resolvedOrderId,
      status: 'ACCEPTED',
      paymentStatus: 'COMPLETED',
      timestamp: new Date().toISOString(),
    });

    res.json({
      data: {
        paymentId,
        orderId: resolvedOrderId,
        status: 'SUCCESS',
        message: 'Payment verified successfully',
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── Payment Status ─────────────────────────────────────────────────────────

router.get('/:id/status', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id AS "paymentId", status, updated_at AS "lastUpdated"
       FROM payments WHERE id = $1 AND customer_id = $2`,
      [req.params.id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    const p = result.rows[0];
    res.json({
      data: {
        paymentId: p.paymentId,
        status: p.status.toUpperCase(),
        lastUpdated: p.lastUpdated,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── Stripe Webhook ─────────────────────────────────────────────────────────

router.post('/webhook/stripe', async (req, res, next) => {
  try {
    const event = req.body;

    if (event.type === 'payment_intent.succeeded') {
      const intentId = event.data.object.id;
      const payment = await pool.query(
        'SELECT order_id FROM payments WHERE payment_gateway_id = $1',
        [intentId]
      );
      if (payment.rows.length > 0) {
        const { order_id: orderId } = payment.rows[0];

        await Promise.all([
          pool.query(
            `UPDATE payments SET status = 'completed', updated_at = NOW() WHERE payment_gateway_id = $1`,
            [intentId]
          ),
          pool.query(
            `UPDATE orders SET payment_status = 'COMPLETED', status = 'ACCEPTED', updated_at = NOW() WHERE id = $1`,
            [orderId]
          ),
        ]);

        // Signal paymentWorkflow
        try {
          const client = await getTemporalClient();
          await client.getHandle(`payment-${orderId}`).signal('paymentConfirmed', { transactionId: intentId });
        } catch (_) {}

        broadcast(orderId, { orderId, status: 'ACCEPTED' });
      }
    } else if (event.type === 'payment_intent.payment_failed') {
      const intentId = event.data.object.id;
      const payment = await pool.query(
        'SELECT order_id FROM payments WHERE payment_gateway_id = $1',
        [intentId]
      );
      if (payment.rows.length > 0) {
        const { order_id: orderId } = payment.rows[0];

        // Signal paymentWorkflow that payment failed
        try {
          const client = await getTemporalClient();
          await client.getHandle(`payment-${orderId}`)
            .signal('paymentFailed', { reason: 'Payment declined by gateway' });
        } catch (_) {}
      }
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
