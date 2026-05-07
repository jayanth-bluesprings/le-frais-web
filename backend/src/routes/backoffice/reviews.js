const express = require('express');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');

const router = express.Router();
router.use(verifyAdmin);

// GET /api/backoffice/reviews
router.get('/', async (req, res, next) => {
  try {
    const { rating, page = 1, limit = 20 } = req.query;
    const params = [];
    const conditions = [];

    if (rating) {
      params.push(+rating);
      conditions.push(`r.rating = $${params.length}`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (page - 1) * limit;
    params.push(limit, offset);
    const lIdx = params.length - 1;
    const oIdx = params.length;

    const { rows } = await pool.query(
      `SELECT
         r.id, r.rating, r.title, r.comment, r.created_at,
         TRIM(COALESCE(c.first_name,'') || ' ' || COALESCE(c.last_name,'')) AS customer_name,
         c.email AS customer_email,
         o.order_number,
         mi.name AS item_name
       FROM reviews r
       LEFT JOIN customers  c  ON c.id  = r.customer_id
       LEFT JOIN orders     o  ON o.id  = r.order_id
       LEFT JOIN menu_items mi ON mi.id = r.menu_item_id
       ${where}
       ORDER BY r.created_at DESC
       LIMIT $${lIdx} OFFSET $${oIdx}`,
      params
    );

    const countParams = rating ? [+rating] : [];
    const countWhere  = rating ? `WHERE r.rating = $1` : '';
    const { rows: countRows } = await pool.query(
      `SELECT COUNT(*)::int AS total FROM reviews r ${countWhere}`,
      countParams
    );

    const { rows: stats } = await pool.query(
      `SELECT
         ROUND(AVG(rating), 2)::float AS avg_rating,
         COUNT(*)::int AS total,
         COUNT(*) FILTER (WHERE rating = 5)::int AS five_star,
         COUNT(*) FILTER (WHERE rating = 4)::int AS four_star,
         COUNT(*) FILTER (WHERE rating = 3)::int AS three_star,
         COUNT(*) FILTER (WHERE rating = 2)::int AS two_star,
         COUNT(*) FILTER (WHERE rating = 1)::int AS one_star
       FROM reviews`
    );

    res.json({ data: rows, total: countRows[0].total, stats: stats[0], page: +page, limit: +limit });
  } catch (err) { next(err); }
});

// DELETE /api/backoffice/reviews/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query(
      `DELETE FROM reviews WHERE id = $1`, [req.params.id]
    );
    if (!rowCount) return res.status(404).json({ error: 'Review not found' });
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
