const express = require('express');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');

const router = express.Router();
router.use(verifyAdmin);

// GET /api/backoffice/discounts
router.get('/', async (req, res, next) => {
  try {
    const { active } = req.query;
    const where = active === 'true'
      ? `WHERE is_active = true AND (valid_till IS NULL OR valid_till > NOW())`
      : active === 'false'
        ? `WHERE is_active = false OR (valid_till IS NOT NULL AND valid_till <= NOW())`
        : '';

    const { rows } = await pool.query(
      `SELECT * FROM discounts ${where} ORDER BY created_at DESC`
    );
    res.json({ data: rows });
  } catch (err) { next(err); }
});

// POST /api/backoffice/discounts
router.post('/', async (req, res, next) => {
  try {
    const {
      code, description, discount_type = 'percentage', discount_value,
      max_discount, min_order_value = 0, valid_from, valid_till,
      max_usage, is_active = true, customer_ids, target_label,
    } = req.body;

    if (!code || discount_value == null)
      return res.status(400).json({ error: 'code and discount_value are required' });
    if (!['percentage', 'flat'].includes(discount_type))
      return res.status(400).json({ error: 'discount_type must be percentage or flat' });
    if (discount_type === 'percentage' && (+discount_value < 0 || +discount_value > 100))
      return res.status(400).json({ error: 'Percentage must be between 0 and 100' });

    const { rows } = await pool.query(
      `INSERT INTO discounts
         (code, description, discount_type, discount_value, max_discount,
          min_order_value, valid_from, valid_till, max_usage, is_active,
          customer_ids, target_label)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        code.toUpperCase(), description || null, discount_type, discount_value,
        max_discount || null, min_order_value,
        valid_from || null, valid_till || null, max_usage || null, is_active,
        (Array.isArray(customer_ids) && customer_ids.length > 0) ? customer_ids : null,
        target_label || null,
      ]
    );
    res.status(201).json({ data: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Discount code already exists' });
    next(err);
  }
});

// PUT /api/backoffice/discounts/:id
router.put('/:id', async (req, res, next) => {
  try {
    const {
      description, discount_type, discount_value, max_discount,
      min_order_value, valid_from, valid_till, max_usage, is_active,
      customer_ids, target_label,
    } = req.body;

    if (discount_type && !['percentage', 'flat'].includes(discount_type))
      return res.status(400).json({ error: 'discount_type must be percentage or flat' });

    // customer_ids: if explicitly passed as empty array, clear it (set to NULL); if not in body, keep existing
    const customerIdsValue = Object.prototype.hasOwnProperty.call(req.body, 'customer_ids')
      ? ((Array.isArray(customer_ids) && customer_ids.length > 0) ? customer_ids : null)
      : undefined;

    const { rows } = await pool.query(
      `UPDATE discounts SET
         description     = COALESCE($1, description),
         discount_type   = COALESCE($2, discount_type),
         discount_value  = COALESCE($3, discount_value),
         max_discount    = COALESCE($4, max_discount),
         min_order_value = COALESCE($5, min_order_value),
         valid_from      = COALESCE($6, valid_from),
         valid_till      = COALESCE($7, valid_till),
         max_usage       = COALESCE($8, max_usage),
         is_active       = COALESCE($9, is_active),
         customer_ids    = CASE WHEN $11 THEN $10::UUID[] ELSE customer_ids END,
         target_label    = COALESCE($12, target_label),
         updated_at      = NOW()
       WHERE id = $13
       RETURNING *`,
      [
        description ?? null, discount_type ?? null, discount_value ?? null,
        max_discount ?? null, min_order_value ?? null,
        valid_from ?? null, valid_till ?? null, max_usage ?? null,
        is_active ?? null,
        customerIdsValue ?? null,
        Object.prototype.hasOwnProperty.call(req.body, 'customer_ids'), // $11 boolean flag
        target_label ?? null,
        req.params.id,
      ]
    );
    if (!rows.length) return res.status(404).json({ error: 'Discount not found' });
    res.json({ data: rows[0] });
  } catch (err) { next(err); }
});

// DELETE /api/backoffice/discounts/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query(
      `DELETE FROM discounts WHERE id = $1`, [req.params.id]
    );
    if (!rowCount) return res.status(404).json({ error: 'Discount not found' });
    res.json({ success: true });
  } catch (err) { next(err); }
});

// POST /api/backoffice/discounts/validate — check if code is usable
router.post('/validate', async (req, res, next) => {
  try {
    const { code, order_total = 0 } = req.body;
    if (!code) return res.status(400).json({ error: 'code is required' });

    const { rows } = await pool.query(
      `SELECT * FROM discounts
       WHERE code = $1 AND is_active = true
         AND (valid_from IS NULL OR valid_from <= NOW())
         AND (valid_till IS NULL OR valid_till > NOW())
         AND (max_usage IS NULL OR usage_count < max_usage)`,
      [code.toUpperCase()]
    );

    if (!rows.length) return res.status(404).json({ error: 'Invalid or expired discount code' });
    const d = rows[0];

    if (+order_total < +d.min_order_value)
      return res.status(422).json({ error: `Minimum order ₹${d.min_order_value} required` });

    let discount_amount =
      d.discount_type === 'percentage'
        ? (+order_total * +d.discount_value) / 100
        : +d.discount_value;

    if (d.max_discount) discount_amount = Math.min(discount_amount, +d.max_discount);

    res.json({ data: { valid: true, discount_amount, discount: d } });
  } catch (err) { next(err); }
});

module.exports = router;
