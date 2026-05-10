const { Router } = require('express');
const { pool } = require('../db');
const { verifyToken, optionalAuth } = require('../middleware/auth');

const router = Router();

// GET /api/discounts — list active discounts
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, code, description,
              discount_type AS "discountType",
              discount_value AS "discountValue",
              COALESCE(discount_percentage, discount_value) AS "discountPercentage",
              max_discount AS "maxDiscount",
              min_order_value AS "minOrderValue",
              is_active AS "isActive",
              valid_till AS "validTill"
       FROM discounts
       WHERE is_active = true
         AND (valid_till IS NULL OR valid_till > NOW())
       ORDER BY created_at DESC`
    );
    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/orders/:orderId/apply-discount
// Mounted separately in orders route; this file exports the handler
async function applyDiscount(req, res, next) {
  try {
    const { orderId } = req.params;
    const { discountCode } = req.body;

    if (!discountCode) {
      return res.status(400).json({ message: 'discountCode is required' });
    }

    const discountResult = await pool.query(
      `SELECT * FROM discounts
       WHERE code = $1 AND is_active = true
         AND (valid_till IS NULL OR valid_till > NOW())`,
      [discountCode.toUpperCase()]
    );

    if (discountResult.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired discount code', errorCode: 'INVALID_CODE' });
    }

    const discount = discountResult.rows[0];

    const orderResult = await pool.query(
      'SELECT id, total_amount, subtotal FROM orders WHERE id = $1',
      [orderId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = orderResult.rows[0];

    if (order.subtotal < discount.min_order_value) {
      return res.status(400).json({
        message: `Minimum order value of ₹${Number(discount.min_order_value).toFixed(0)} required`,
        errorCode: 'MIN_ORDER_NOT_MET',
      });
    }

    const pct = discount.discount_percentage ?? discount.discount_value ?? 0;
    let discountAmount =
      discount.discount_type === 'flat'
        ? Math.round(+discount.discount_value)
        : Math.round((order.subtotal * +pct) / 100);
    if (discount.max_discount && discountAmount > discount.max_discount) {
      discountAmount = discount.max_discount;
    }

    const newTotal = Math.max(0, order.total_amount - discountAmount);

    await pool.query(
      `UPDATE orders SET discount = $1, total_amount = $2, updated_at = NOW() WHERE id = $3`,
      [discountAmount, newTotal, orderId]
    );

    res.json({
      data: {
        discountAmount,
        newTotal,
        message: 'Discount code applied successfully',
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { router, applyDiscount };
