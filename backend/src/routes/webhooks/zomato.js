const express = require('express');
const crypto  = require('crypto');
const { pool } = require('../../db');
const { createOrder: createOrderDirect } = require('../../temporal/activities');

const router = express.Router();

// POST /api/webhooks/zomato
router.post('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT webhook_secret, is_enabled FROM aggregator_integrations WHERE platform = 'zomato'`
    );
    const cfg = rows[0];

    if (!cfg?.is_enabled) return res.json({ received: true });

    // Verify x-zomato-token header when a secret is configured
    if (cfg.webhook_secret) {
      const token    = req.headers['x-zomato-token'] || '';
      const expected = crypto
        .createHmac('sha256', cfg.webhook_secret)
        .update(JSON.stringify(req.body))
        .digest('hex');
      if (token !== expected) return res.status(401).json({ error: 'Invalid token' });
    }

    const zm       = req.body;
    const orderId  = zm.order_id || zm.id || crypto.randomUUID();
    const orderType = (zm.order_type || zm.fulfillment_type || '').toLowerCase().includes('deliver')
      ? 'Delivery'
      : 'Pickup';

    const payload = {
      orderId,
      orderType,
      customerName: zm.customer?.name || zm.user_info?.name || 'Zomato Customer',
      phone:            zm.customer?.phone || zm.user_info?.phone_number || null,
      deliveryAddress:  zm.delivery_address?.address || zm.address || null,
      items: (zm.items || zm.order_items || []).map((i) => ({
        itemId:   i.item_id || i.id || crypto.randomUUID(),
        name:     i.name || i.item_name,
        price:    typeof i.price === 'number' ? i.price / 100 : Number(i.price || 0),
        quantity: i.quantity || 1,
        isVeg:    i.is_veg ?? null,
      })),
      specialInstructions: zm.special_instructions || zm.user_note || null,
      paymentMethod: (zm.payment_method || 'ONLINE').toUpperCase(),
      source: 'zomato',
    };

    await createOrderDirect(payload);
    res.json({ received: true, orderId });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
