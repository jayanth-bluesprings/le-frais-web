const express = require('express');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');

const router = express.Router();
router.use(verifyAdmin);

// GET /api/backoffice/settings  — returns all settings as { key: value }
router.get('/', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`SELECT key, value FROM restaurant_settings ORDER BY key`);
    const settings = Object.fromEntries(rows.map(r => [r.key, r.value]));
    res.json({ data: settings });
  } catch (err) { next(err); }
});

// PUT /api/backoffice/settings  — body: { key: value, ... }  (partial update OK)
router.put('/', async (req, res, next) => {
  try {
    const updates = req.body;
    if (!updates || !Object.keys(updates).length)
      return res.status(400).json({ error: 'No settings provided' });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const [key, value] of Object.entries(updates)) {
        await client.query(
          `INSERT INTO restaurant_settings (key, value, updated_at)
           VALUES ($1, $2, NOW())
           ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()`,
          [key, String(value)]
        );
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }

    const { rows } = await pool.query(`SELECT key, value FROM restaurant_settings ORDER BY key`);
    res.json({ data: Object.fromEntries(rows.map(r => [r.key, r.value])) });
  } catch (err) { next(err); }
});

module.exports = router;
