const { Router } = require('express');
const { pool } = require('../db');
const { verifyToken, optionalAuth } = require('../middleware/auth');

const router = Router();

// GET /api/discounts — list active, valid, not-exhausted discounts (public)
// Targeted discounts (customer_ids set) are only returned for that specific customer.
// Global discounts (customer_ids IS NULL) are returned to everyone.
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const userId = req.user?.userId ?? null;
    const params = [];
    let customerFilter;

    if (userId) {
      params.push(userId);
      customerFilter = `AND (customer_ids IS NULL OR $${params.length} = ANY(customer_ids))`;
    } else {
      customerFilter = `AND customer_ids IS NULL`;
    }

    const result = await pool.query(
      `SELECT id, code, description,
              discount_type AS "discountType",
              discount_value AS "discountValue",
              COALESCE(discount_percentage, discount_value) AS "discountPercentage",
              max_discount AS "maxDiscount",
              min_order_value AS "minOrderValue",
              is_active AS "isActive",
              valid_from AS "validFrom",
              valid_till AS "validTill",
              max_usage AS "maxUsage",
              usage_count AS "usageCount"
       FROM discounts
       WHERE is_active = true
         AND (valid_from IS NULL OR valid_from <= NOW())
         AND (valid_till IS NULL OR valid_till > NOW())
         AND (max_usage = 0 OR usage_count < max_usage)
         ${customerFilter}
       ORDER BY created_at DESC`,
      params
    );
    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

// POST /api/discounts/validate — validate a code + compute discount for a given subtotal (public)
router.post('/validate', optionalAuth, async (req, res, next) => {
  try {
    const { code, subtotal = 0 } = req.body;
    if (!code) return res.status(400).json({ message: 'code is required' });

    const result = await pool.query(
      `SELECT * FROM discounts
       WHERE UPPER(code) = $1 AND is_active = true
         AND (valid_from IS NULL OR valid_from <= NOW())
         AND (valid_till IS NULL OR valid_till > NOW())`,
      [code.toString().toUpperCase()]
    );

    if (result.rows.length === 0) {
      return res.json({ valid: false, message: 'Invalid or expired discount code' });
    }

    const d = result.rows[0];

    // Check usage limit
    if (d.max_usage > 0 && d.usage_count >= d.max_usage) {
      return res.json({ valid: false, message: 'Discount code usage limit reached' });
    }

    // If discount has customer_ids restriction, verify the user is in the list
    if (d.customer_ids && d.customer_ids.length > 0) {
      const userId = req.user?.userId;
      if (!userId || !d.customer_ids.includes(userId)) {
        return res.json({ valid: false, message: 'This offer is not available for your account' });
      }
    }

    const minOrderValue = parseFloat(d.min_order_value) || 0;
    const cartSubtotal = parseFloat(subtotal) || 0;
    const canApply = cartSubtotal >= minOrderValue;
    const amountNeeded = canApply ? 0 : Math.ceil(minOrderValue - cartSubtotal);

    const pct = parseFloat(d.discount_percentage ?? d.discount_value ?? 0);
    let discountAmount = d.discount_type === 'flat'
      ? Math.round(parseFloat(d.discount_value))
      : Math.round((cartSubtotal * pct) / 100);
    if (d.max_discount && discountAmount > parseFloat(d.max_discount)) {
      discountAmount = Math.round(parseFloat(d.max_discount));
    }

    res.json({
      valid: true,
      canApply,
      discountAmount: canApply ? discountAmount : 0,
      amountNeeded,
      discount: {
        id: d.id,
        code: d.code,
        description: d.description,
        discountType: d.discount_type,
        discountValue: parseFloat(d.discount_value),
        discountPercentage: parseFloat(d.discount_percentage ?? d.discount_value ?? 0),
        maxDiscount: parseFloat(d.max_discount || 0),
        minOrderValue,
        validTill: d.valid_till,
        validFrom: d.valid_from,
        maxUsage: d.max_usage,
        usageCount: d.usage_count,
      },
    });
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
       WHERE UPPER(code) = $1 AND is_active = true
         AND (valid_from IS NULL OR valid_from <= NOW())
         AND (valid_till IS NULL OR valid_till > NOW())`,
      [discountCode.toString().toUpperCase()]
    );

    if (discountResult.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired discount code', errorCode: 'INVALID_CODE' });
    }

    const discount = discountResult.rows[0];

    // Check usage limit
    if (discount.max_usage > 0 && discount.usage_count >= discount.max_usage) {
      return res.status(400).json({ message: 'Discount code usage limit reached', errorCode: 'USAGE_LIMIT_REACHED' });
    }

    // If discount has customer_ids restriction, verify the user is in the list
    if (discount.customer_ids && discount.customer_ids.length > 0) {
      const userId = req.user?.userId;
      if (!userId || !discount.customer_ids.includes(userId)) {
        return res.status(403).json({ message: 'This offer is not available for your account', errorCode: 'NOT_ELIGIBLE' });
      }
    }

    const orderResult = await pool.query(
      'SELECT id, total_amount, subtotal FROM orders WHERE id = $1',
      [orderId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const order = orderResult.rows[0];
    const minOrderValue = parseFloat(discount.min_order_value) || 0;

    if (parseFloat(order.subtotal) < minOrderValue) {
      return res.status(400).json({
        message: `Minimum order value of ₹${minOrderValue.toFixed(0)} required`,
        errorCode: 'MIN_ORDER_NOT_MET',
      });
    }

    const pct = parseFloat(discount.discount_percentage ?? discount.discount_value ?? 0);
    let discountAmount =
      discount.discount_type === 'flat'
        ? Math.round(parseFloat(discount.discount_value))
        : Math.round((parseFloat(order.subtotal) * pct) / 100);
    if (discount.max_discount && discountAmount > parseFloat(discount.max_discount)) {
      discountAmount = Math.round(parseFloat(discount.max_discount));
    }

    const newTotal = Math.max(0, parseFloat(order.total_amount) - discountAmount);

    await pool.query(
      `UPDATE orders SET discount = $1, total_amount = $2, updated_at = NOW() WHERE id = $3`,
      [discountAmount, newTotal, orderId]
    );

    // Increment usage count
    await pool.query(
      `UPDATE discounts SET usage_count = usage_count + 1, updated_at = NOW() WHERE id = $1`,
      [discount.id]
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
