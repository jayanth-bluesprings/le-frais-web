const express = require('express');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');

const router = express.Router();
router.use(verifyAdmin);

// GET /api/backoffice/customers
router.get('/', async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const params = [];

    const where = search
      ? (params.push(`%${search}%`),
         `WHERE (c.first_name || ' ' || c.last_name) ILIKE $1 OR c.email ILIKE $1 OR c.phone ILIKE $1`)
      : '';

    params.push(limit, offset);
    const limitIdx = params.length - 1;
    const offsetIdx = params.length;

    const { rows } = await pool.query(
      `SELECT
         c.id,
         TRIM(COALESCE(c.first_name,'') || ' ' || COALESCE(c.last_name,'')) AS name,
         c.email, c.phone, c.created_at,
         COUNT(o.id)::int                             AS total_orders,
         COALESCE(SUM(o.total_amount), 0)::numeric    AS total_spent,
         MAX(o.created_at)                            AS last_order_at
       FROM customers c
       LEFT JOIN orders o ON o.customer_id = c.id
       ${where}
       GROUP BY c.id
       ORDER BY c.created_at DESC
       LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      params
    );

    const countParams = search ? [`%${search}%`] : [];
    const { rows: countRows } = await pool.query(
      `SELECT COUNT(*)::int AS total FROM customers c ${where}`,
      countParams
    );

    res.json({ data: rows, total: countRows[0].total, page: +page, limit: +limit });
  } catch (err) { next(err); }
});

// GET /api/backoffice/customers/search?search=xyz&limit=20
// Lightweight search returning id, first_name, last_name, email — used for discount customer targeting UI
router.get('/search', async (req, res, next) => {
  try {
    const { search = '', limit = 20 } = req.query;
    const params = [`%${search}%`, Math.min(+limit, 100)];

    const { rows } = await pool.query(
      `SELECT id, first_name, last_name, email
       FROM customers
       WHERE (first_name || ' ' || last_name) ILIKE $1
          OR email ILIKE $1
          OR phone ILIKE $1
       ORDER BY first_name, last_name
       LIMIT $2`,
      params
    );
    res.json({ data: rows });
  } catch (err) { next(err); }
});

// GET /api/backoffice/customers/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         c.id,
         TRIM(COALESCE(c.first_name,'') || ' ' || COALESCE(c.last_name,'')) AS name,
         c.email, c.phone, c.created_at,
         COUNT(o.id)::int                             AS total_orders,
         COALESCE(SUM(o.total_amount), 0)::numeric    AS total_spent,
         MAX(o.created_at)                            AS last_order_at
       FROM customers c
       LEFT JOIN orders o ON o.customer_id = c.id
       WHERE c.id = $1
       GROUP BY c.id`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Customer not found' });

    const { rows: orders } = await pool.query(
      `SELECT id, order_number, status, total_amount, source, created_at
       FROM orders WHERE customer_id = $1 ORDER BY created_at DESC LIMIT 20`,
      [req.params.id]
    );

    res.json({ data: { ...rows[0], recent_orders: orders } });
  } catch (err) { next(err); }
});

module.exports = router;
