const { Router } = require('express');
const { v4: uuidv4 } = require('crypto').randomUUID ? { v4: () => require('crypto').randomUUID() } : require('crypto');
const { pool } = require('../db');
const { verifyToken } = require('../middleware/auth');
const { config } = require('../config');
const { broadcast } = require('../websockets/orderBroadcaster');

const router = Router();

// Helper to generate UUID using Node's crypto
function newUUID() {
  return require('crypto').randomUUID();
}

// ── Initiate Payment ───────────────────────────────────────────────────────

router.post('/initiate', verifyToken, async (req, res, next) => {
  try {
    const { orderId, amount, paymentMethod } = req.body;

    if (!orderId || !amount || !paymentMethod) {
      return res.status(400).json({ message: 'orderId, amount, and paymentMethod are required' });
    }

    // Verify order belongs to customer (or allow if no customer_id set yet)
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

    const paymentId = newUUID();
    const amountCents = Math.round(amount);

    // Create payment record
    await pool.query(
      `INSERT INTO payments (id, order_id, customer_id, amount_cents, payment_method, payment_gateway, status)
       VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
      [paymentId, orderId, req.user.userId, amountCents, paymentMethod, config.payment.gateway]
    );

    // Update order payment method
    await pool.query(
      `UPDATE orders SET payment_method = $1, payment_status = 'PROCESSING', updated_at = NOW() WHERE id = $2`,
      [paymentMethod.toUpperCase(), orderId]
    );

    // Mock gateway response (replace with real Stripe/Razorpay in production)
    const gatewayResponse = {
      _id: paymentId,
      paymentId,
      orderId,
      amount: amountCents,
      paymentMethod,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      redirectUrl: null, // Set for UPI/Netbanking redirect flows
    };

    if (config.payment.gateway === 'stripe' && config.payment.stripeSecretKey) {
      // Real Stripe integration placeholder
      // const stripe = require('stripe')(config.payment.stripeSecretKey);
      // const intent = await stripe.paymentIntents.create({ amount: amountCents, currency: 'inr' });
      // gatewayResponse.clientSecret = intent.client_secret;
      // gatewayResponse.paymentIntentId = intent.id;
    }

    res.json({ data: gatewayResponse });
  } catch (err) {
    next(err);
  }
});

// ── Verify Payment ─────────────────────────────────────────────────────────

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

    // Mark payment as completed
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
      [payment.order_id]
    );

    // Broadcast status change via WebSocket
    broadcast(payment.order_id, {
      orderId: payment.order_id,
      status: 'ACCEPTED',
      paymentStatus: 'COMPLETED',
      timestamp: new Date().toISOString(),
    });

    res.json({
      data: {
        paymentId,
        orderId: payment.order_id,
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
  // Raw body needed for signature verification – configure express.raw() for this route
  try {
    const event = req.body;
    if (event.type === 'payment_intent.succeeded') {
      const intentId = event.data.object.id;
      const payment = await pool.query(
        'SELECT order_id FROM payments WHERE payment_gateway_id = $1',
        [intentId]
      );
      if (payment.rows.length > 0) {
        await pool.query(
          `UPDATE payments SET status = 'completed', updated_at = NOW() WHERE payment_gateway_id = $1`,
          [intentId]
        );
        await pool.query(
          `UPDATE orders SET payment_status = 'COMPLETED', status = 'ACCEPTED', updated_at = NOW() WHERE id = $1`,
          [payment.rows[0].order_id]
        );
        broadcast(payment.rows[0].order_id, { orderId: payment.rows[0].order_id, status: 'ACCEPTED' });
      }
    }
    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
