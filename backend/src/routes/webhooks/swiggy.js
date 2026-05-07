const express = require('express');
const crypto  = require('crypto');
const { pool } = require('../../db');
const { createOrder: createOrderDirect } = require('../../temporal/activities');

const router = express.Router();

// POST /api/webhooks/swiggy
router.post('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT webhook_secret, is_enabled FROM aggregator_integrations WHERE platform = 'swiggy'`
    );
    const cfg = rows[0];

    // Always acknowledge quickly — Swiggy retries on non-2xx
    if (!cfg?.is_enabled) return res.json({ received: true });

    // Verify HMAC signature when a secret is configured
    if (cfg.webhook_secret) {
      const sig      = req.headers['x-swiggy-signature'] || '';
      const expected = crypto
        .createHmac('sha256', cfg.webhook_secret)
        .update(JSON.stringify(req.body))
        .digest('hex');
      if (sig !== expected) return res.status(401).json({ error: 'Invalid signature' });
    }

    const sw       = req.body;
    const orderId  = sw.order_id || crypto.randomUUID();
    const orderType = (sw.order_type || '').toLowerCase().includes('deliver') ? 'Delivery' : 'Pickup';

    const payload = {
      orderId,
      orderType,
      customerName: sw.customer?.name || 'Swiggy Customer',
      phone:            sw.customer?.phone || null,
      deliveryAddress:  sw.delivery_address?.full_address || null,
      items: (sw.items || []).map((i) => ({
        itemId:   i.item_id || crypto.randomUUID(),
        name:     i.name,
        price:    typeof i.price === 'number' ? i.price / 100 : Number(i.price || 0),
        quantity: i.quantity || 1,
        isVeg:    i.is_veg ?? null,
      })),
      specialInstructions: sw.special_instructions || null,
      paymentMethod: (sw.payment?.method || 'ONLINE').toUpperCase(),
      source: 'swiggy',
    };

    await createOrderDirect(payload);
    res.json({ received: true, orderId });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
