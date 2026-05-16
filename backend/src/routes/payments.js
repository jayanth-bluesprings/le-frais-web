const { randomUUID } = require('crypto');
const { Router }     = require('express');
const express        = require('express');
const { pool }       = require('../db');
const { verifyToken } = require('../middleware/auth');
const { config }     = require('../config');
const { broadcast }  = require('../websockets/orderBroadcaster');
const { getTemporalClient } = require('../temporal/client');
const {
  createGatewayOrder,
  verifyRazorpaySignature,
  verifyStripePayment,
  verifyRazorpayWebhook,
  constructStripeEvent,
} = require('../services/paymentGateway');

const router = Router();

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

async function _markPaid(orderId, transactionRef) {
  await Promise.all([
    pool.query(
      `UPDATE payments SET status = 'completed', payment_gateway_id = $1, updated_at = NOW()
       WHERE order_id = $2 AND status != 'completed'`,
      [transactionRef, orderId]
    ),
    pool.query(
      `UPDATE orders SET payment_status = 'COMPLETED', status = 'ACCEPTED', updated_at = NOW()
       WHERE id = $1`,
      [orderId]
    ),
  ]);
  try {
    const client = await getTemporalClient();
    await client.getHandle(`payment-${orderId}`)
      .signal('paymentConfirmed', { transactionId: transactionRef });
  } catch (_) {}
  broadcast(orderId, { orderId, status: 'ACCEPTED', paymentStatus: 'COMPLETED', timestamp: new Date().toISOString() });
}

async function _markFailed(orderId, reason) {
  await pool.query(
    `UPDATE orders SET payment_status = 'FAILED', updated_at = NOW() WHERE id = $1`,
    [orderId]
  );
  try {
    const client = await getTemporalClient();
    await client.getHandle(`payment-${orderId}`)
      .signal('paymentFailed', { reason });
  } catch (_) {}
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/initiate
// Creates a gateway order and returns the data the client needs to open checkout.
// ─────────────────────────────────────────────────────────────────────────────

router.post('/initiate', verifyToken, async (req, res, next) => {
  try {
    const { orderId, amount, paymentMethod } = req.body;

    if (!orderId || !amount || !paymentMethod) {
      return res.status(400).json({ message: 'orderId, amount, and paymentMethod are required' });
    }

    const orderResult = await pool.query(
      `SELECT o.id, o.total_amount, o.payment_status,
              c.first_name, c.last_name, c.email, c.phone
       FROM orders o
       LEFT JOIN customers c ON c.id = $2
       WHERE o.id = $1`,
      [orderId, req.user.userId]
    );
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = orderResult.rows[0];
    if (order.payment_status === 'COMPLETED') {
      return res.status(400).json({ message: 'Order already paid', errorCode: 'ALREADY_PAID' });
    }

    const paymentId   = randomUUID();
    const amountCents = Math.round(amount * 100); // store in paise/cents
    const method      = paymentMethod.toUpperCase();

    // Cash orders skip gateway — just record the intent
    if (method === 'CASH') {
      await pool.query(
        `INSERT INTO payments (id, order_id, customer_id, amount_cents, payment_method, payment_gateway, status)
         VALUES ($1, $2, $3, $4, $5, 'cash', 'pending')`,
        [paymentId, orderId, req.user.userId, amountCents, method]
      );
      await pool.query(
        `UPDATE orders SET payment_method = $1, payment_status = 'PENDING', updated_at = NOW() WHERE id = $2`,
        [method, orderId]
      );
      return res.json({
        data: {
          paymentId, orderId, amount: amountCents, currency: 'INR',
          paymentMethod: method, gateway: 'cash', gatewayData: {}, status: 'PENDING',
          createdAt: new Date().toISOString(),
        },
      });
    }

    // Create gateway order (Razorpay / Stripe / mock)
    const customerName  = [order.first_name, order.last_name].filter(Boolean).join(' ');
    const gatewayResult = await createGatewayOrder({
      orderId,
      amountRupees: amount,
      currency: 'INR',
      customerName,
      customerEmail: order.email || '',
      customerPhone: order.phone || '',
    });

    await pool.query(
      `INSERT INTO payments (id, order_id, customer_id, amount_cents, payment_method, payment_gateway, payment_gateway_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')`,
      [paymentId, orderId, req.user.userId, amountCents, method, gatewayResult.gateway, gatewayResult.gatewayOrderId]
    );

    await pool.query(
      `UPDATE orders SET payment_method = $1, payment_status = 'PROCESSING', updated_at = NOW() WHERE id = $2`,
      [method, orderId]
    );

    // Start Temporal paymentWorkflow in background (non-blocking)
    try {
      const client = await getTemporalClient();
      await client.start(require('../temporal/workflows').paymentWorkflow, {
        taskQueue: config.temporal.taskQueue,
        workflowId: `payment-${orderId}`,
        args: [orderId, req.user.userId, amountCents, gatewayResult.gateway],
      });
    } catch (_) {}

    res.json({
      data: {
        paymentId,
        orderId,
        amount: amountCents,
        currency: 'INR',
        paymentMethod: method,
        gateway:     gatewayResult.gateway,
        gatewayData: gatewayResult.gatewayData,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/verify
// Client calls this after the gateway checkout completes successfully.
// ─────────────────────────────────────────────────────────────────────────────

router.post('/verify', verifyToken, async (req, res, next) => {
  try {
    const {
      paymentId,
      // Razorpay
      razorpayPaymentId, razorpayOrderId, razorpaySignature,
      // Stripe
      stripePaymentIntentId,
      // Cash / mock
      transactionId,
    } = req.body;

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

    const payment  = paymentResult.rows[0];
    const orderId  = payment.order_id;
    const gateway  = payment.payment_gateway;
    let transactionRef = transactionId;

    if (gateway === 'razorpay') {
      if (!razorpayPaymentId || !razorpayOrderId || !razorpaySignature) {
        return res.status(400).json({ message: 'razorpayPaymentId, razorpayOrderId, and razorpaySignature are required' });
      }
      const valid = verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature });
      if (!valid) {
        return res.status(400).json({ message: 'Payment signature verification failed', errorCode: 'INVALID_SIGNATURE' });
      }
      transactionRef = razorpayPaymentId;

    } else if (gateway === 'stripe') {
      if (!stripePaymentIntentId) {
        return res.status(400).json({ message: 'stripePaymentIntentId is required' });
      }
      const succeeded = await verifyStripePayment(stripePaymentIntentId);
      if (!succeeded) {
        return res.status(400).json({ message: 'Stripe payment not yet succeeded', errorCode: 'PAYMENT_INCOMPLETE' });
      }
      transactionRef = stripePaymentIntentId;

    } else {
      // mock or cash manual confirm
      transactionRef = transactionId || `mock_${Date.now()}`;
    }

    await _markPaid(orderId, transactionRef);

    res.json({
      data: {
        paymentId,
        orderId,
        status:  'SUCCESS',
        message: 'Payment verified successfully',
        transactionId: transactionRef,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/payments/:id/status
// ─────────────────────────────────────────────────────────────────────────────

router.get('/:id/status', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id AS "paymentId", status, payment_gateway AS gateway, updated_at AS "lastUpdated"
       FROM payments WHERE id = $1 AND customer_id = $2`,
      [req.params.id, req.user.userId]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Payment not found' });
    }
    const p = result.rows[0];
    res.json({ data: { paymentId: p.paymentId, status: p.status.toUpperCase(), gateway: p.gateway, lastUpdated: p.lastUpdated } });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/webhook/razorpay
// Razorpay sends webhooks here. Mount BEFORE any json body-parser so we get raw body.
// ─────────────────────────────────────────────────────────────────────────────

router.post('/webhook/razorpay', express.raw({ type: 'application/json' }), async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    if (!verifyRazorpayWebhook(req.body, signature)) {
      return res.status(400).json({ message: 'Invalid webhook signature' });
    }

    const event   = JSON.parse(req.body.toString());
    const entity  = event.payload?.payment?.entity;

    if (event.event === 'payment.captured' && entity) {
      const razorpayOrderId = entity.order_id;
      const payRow = await pool.query(
        `SELECT order_id FROM payments WHERE payment_gateway_id = $1`,
        [razorpayOrderId]
      );
      if (payRow.rows.length > 0) {
        await _markPaid(payRow.rows[0].order_id, entity.id);
      }
    } else if (event.event === 'payment.failed' && entity) {
      const razorpayOrderId = entity.order_id;
      const payRow = await pool.query(
        `SELECT order_id FROM payments WHERE payment_gateway_id = $1`,
        [razorpayOrderId]
      );
      if (payRow.rows.length > 0) {
        await _markFailed(payRow.rows[0].order_id, entity.error_description || 'Payment failed');
      }
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/webhook/stripe
// Stripe sends webhooks here. express.raw() required before json parser.
// ─────────────────────────────────────────────────────────────────────────────

router.post('/webhook/stripe', express.raw({ type: 'application/json' }), async (req, res, next) => {
  try {
    const signature = req.headers['stripe-signature'];
    if (!config.payment.stripeWebhookSecret || !signature) {
      return res.status(400).json({ message: 'Webhook secret not configured or missing signature' });
    }

    let event;
    try {
      event = constructStripeEvent(req.body, signature);
    } catch (err) {
      return res.status(400).json({ message: `Webhook signature verification failed: ${err.message}` });
    }

    if (event.type === 'payment_intent.succeeded') {
      const intentId = event.data.object.id;
      const orderId  = event.data.object.metadata?.orderId;
      if (orderId) {
        await _markPaid(orderId, intentId);
      }
    } else if (event.type === 'payment_intent.payment_failed') {
      const intentId = event.data.object.id;
      const orderId  = event.data.object.metadata?.orderId;
      if (orderId) {
        await _markFailed(orderId, event.data.object.last_payment_error?.message || 'Payment declined');
      }
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
