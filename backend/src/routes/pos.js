const { Router } = require('express');
const { pool } = require('../db');

const router = Router();

// GET /api/pos/menu
// Returns all categories + all items (including unavailable) for the POS terminal.
// No auth required — POS is operated inside the restaurant.
router.get('/menu', async (req, res, next) => {
  try {
    const [catResult, itemResult] = await Promise.all([
      pool.query(`
        SELECT id, name, display_order AS sort
        FROM menu_categories
        WHERE is_active = true
        ORDER BY display_order ASC, name ASC
      `),
      pool.query(`
        SELECT mi.id,
               mi.name,
               mi.category_id                                                            AS "categoryId",
               mi.price_cents,
               mi.image_url                                                              AS "imageUrl",
               mi.is_vegetarian                                                          AS "isVeg",
               mi.is_available                                                           AS "isActive",
               mi.daily_limit                                                            AS "dailyLimit",
               CASE WHEN mi.sold_today_date = CURRENT_DATE THEN mi.sold_today ELSE 0 END AS "soldToday",
               CASE WHEN mi.sold_today_date = CURRENT_DATE THEN mi.sold_today_date::text ELSE NULL END AS "soldTodayDate"
        FROM menu_items mi
        ORDER BY mi.display_order ASC, mi.name ASC
      `),
    ]);

    const categories = [
      { id: 'cat_all', name: 'All items', sort: 0 },
      ...catResult.rows.map((c) => ({ id: c.id, name: c.name, sort: c.sort })),
    ];

    const items = itemResult.rows.map((i) => ({
      id: i.id,
      name: i.name,
      categoryId: i.categoryId,
      price: Math.round(i.price_cents / 100),
      imageUrl: i.imageUrl || '',
      isVeg: i.isVeg || false,
      isActive: i.isActive !== false,
      dailyLimit: i.dailyLimit || null,
      soldToday: Number(i.soldToday) || 0,
      soldTodayDate: i.soldTodayDate || null,
    }));

    res.json({ categories, items });
  } catch (err) {
    next(err);
  }
});

// PUT /api/pos/items/:id/toggle
router.put('/items/:id/toggle', async (req, res, next) => {
  try {
    await pool.query(`
      UPDATE menu_items
      SET is_available    = NOT is_available,
          sold_today      = CASE WHEN NOT is_available AND daily_limit IS NOT NULL THEN 0    ELSE sold_today      END,
          sold_today_date = CASE WHEN NOT is_available AND daily_limit IS NOT NULL THEN CURRENT_DATE ELSE sold_today_date END,
          updated_at      = NOW()
      WHERE id = $1
    `, [req.params.id]);

    const result = await pool.query(
      `SELECT id, is_available AS "isActive" FROM menu_items WHERE id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// POST /api/pos/items
// Accepts an optional `id` UUID so the POS can pre-assign the ID and keep local + DB in sync.
router.post('/items', async (req, res, next) => {
  try {
    const { id, name, categoryId, price, imageUrl, isVeg, isActive, dailyLimit } = req.body;
    if (!name) return res.status(400).json({ message: 'name is required' });
    const priceCents = Math.round(Number(price || 0) * 100);

    let resultId;
    if (id) {
      const r = await pool.query(
        `INSERT INTO menu_items (id, category_id, name, price_cents, image_url, is_vegetarian, is_available, daily_limit)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE
           SET name          = EXCLUDED.name,
               price_cents   = EXCLUDED.price_cents,
               category_id   = EXCLUDED.category_id,
               image_url     = EXCLUDED.image_url,
               is_vegetarian = EXCLUDED.is_vegetarian,
               is_available  = EXCLUDED.is_available,
               daily_limit   = EXCLUDED.daily_limit,
               updated_at    = NOW()
         RETURNING id`,
        [id, categoryId || null, name, priceCents, imageUrl || null, isVeg || false, isActive !== false, dailyLimit || null]
      );
      resultId = r.rows[0].id;
    } else {
      const r = await pool.query(
        `INSERT INTO menu_items (category_id, name, price_cents, image_url, is_vegetarian, is_available, daily_limit)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [categoryId || null, name, priceCents, imageUrl || null, isVeg || false, isActive !== false, dailyLimit || null]
      );
      resultId = r.rows[0].id;
    }

    res.status(201).json({ data: { id: resultId } });
  } catch (err) {
    next(err);
  }
});

// PUT /api/pos/items/:id
router.put('/items/:id', async (req, res, next) => {
  try {
    const { name, categoryId, price, imageUrl, isVeg, isActive, dailyLimit } = req.body;
    const priceCents = Math.round(Number(price || 0) * 100);

    const result = await pool.query(
      `UPDATE menu_items
       SET name          = $1,
           category_id   = $2,
           price_cents   = $3,
           image_url     = $4,
           is_vegetarian = $5,
           is_available  = $6,
           daily_limit   = $7,
           updated_at    = NOW()
       WHERE id = $8
       RETURNING id`,
      [name, categoryId || null, priceCents, imageUrl || null, isVeg || false, isActive !== false, dailyLimit || null, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    res.json({ data: { id: result.rows[0].id } });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
