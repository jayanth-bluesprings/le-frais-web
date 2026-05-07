const { Router } = require('express');
const { pool } = require('../../db');
const { verifyAdmin, verifyAdminRole } = require('../../middleware/auth');

const router = Router();
router.use(verifyAdmin);

// ── Lazy daily reset ────────────────────────────────────────────────────────
// Runs at most once per request when the date has rolled over.

async function lazyResetIfNeeded() {
  try {
    await pool.query(`
      UPDATE menu_items
      SET sold_today      = 0,
          sold_today_date = CURRENT_DATE,
          is_available    = CASE WHEN daily_limit IS NOT NULL THEN true ELSE is_available END,
          updated_at      = NOW()
      WHERE sold_today_date < CURRENT_DATE
    `);
  } catch (_) {}
}

// ── Item select helper ──────────────────────────────────────────────────────

const ITEM_SELECT = `
  mi.id,
  mi.name,
  mi.description,
  mi.price_cents                        AS "priceCents",
  ROUND(mi.price_cents::numeric / 100, 2) AS price,
  mi.category_id                        AS "categoryId",
  mc.name                               AS "categoryName",
  mi.image_url                          AS "imageUrl",
  mi.is_vegetarian                      AS "isVeg",
  mi.is_spicy                           AS "isSpicy",
  mi.spice_level                        AS "spiceLevel",
  mi.calories,
  mi.tags,
  mi.dietary,
  mi.rating,
  mi.rating_count                       AS "ratingCount",
  mi.preparation_time                   AS "preparationTime",
  mi.is_available                       AS "isAvailable",
  mi.daily_limit                        AS "dailyLimit",
  CASE WHEN mi.sold_today_date = CURRENT_DATE THEN mi.sold_today ELSE 0 END AS "soldToday",
  mi.display_order                      AS "displayOrder",
  mi.created_at                         AS "createdAt",
  mi.updated_at                         AS "updatedAt"
`;

// ── Categories ──────────────────────────────────────────────────────────────

router.get('/categories', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, description, image_url AS "imageUrl",
              display_order AS "displayOrder", is_active AS "isActive",
              created_at AS "createdAt"
       FROM menu_categories ORDER BY display_order ASC, name ASC`
    );
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

router.post('/categories', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const { name, description, imageUrl, displayOrder } = req.body;
    if (!name) return res.status(400).json({ message: 'name is required' });

    const result = await pool.query(
      `INSERT INTO menu_categories (name, description, image_url, display_order)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, description, image_url AS "imageUrl",
                 display_order AS "displayOrder", is_active AS "isActive"`,
      [name, description || null, imageUrl || null, displayOrder || 0]
    );
    res.status(201).json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.put('/categories/:id', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const { name, description, imageUrl, displayOrder, isActive } = req.body;
    const result = await pool.query(
      `UPDATE menu_categories
       SET name          = COALESCE($1, name),
           description   = COALESCE($2, description),
           image_url     = COALESCE($3, image_url),
           display_order = COALESCE($4, display_order),
           is_active     = COALESCE($5, is_active),
           updated_at    = NOW()
       WHERE id = $6
       RETURNING id, name, description, image_url AS "imageUrl",
                 display_order AS "displayOrder", is_active AS "isActive"`,
      [name, description, imageUrl, displayOrder, isActive, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Category not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.delete('/categories/:id', verifyAdminRole('owner'), async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM menu_categories WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Category not found' });
    res.json({ message: 'Category deleted' });
  } catch (err) { next(err); }
});

// ── Menu Items ──────────────────────────────────────────────────────────────

router.get('/items', async (req, res, next) => {
  try {
    await lazyResetIfNeeded();

    const { categoryId, isAvailable, search } = req.query;
    const page  = Math.max(1, parseInt(req.query.page  || '1',  10));
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit || '25', 10)));
    const offset = (page - 1) * limit;

    const conditions = [];
    const params = [];

    if (categoryId)                { params.push(categoryId);               conditions.push(`mi.category_id = $${params.length}`); }
    if (isAvailable !== undefined) { params.push(isAvailable === 'true');    conditions.push(`mi.is_available = $${params.length}`); }
    if (search)                    { params.push(`%${search.trim()}%`);      conditions.push(`mi.name ILIKE $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const [dataResult, countResult] = await Promise.all([
      pool.query(
        `SELECT ${ITEM_SELECT}
         FROM menu_items mi
         LEFT JOIN menu_categories mc ON mc.id = mi.category_id
         ${where}
         ORDER BY mi.display_order ASC, mi.name ASC
         LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
        [...params, limit, offset]
      ),
      pool.query(
        `SELECT COUNT(*) FROM menu_items mi ${where}`,
        params
      ),
    ]);

    res.json({
      data: dataResult.rows,
      meta: { total: parseInt(countResult.rows[0].count, 10), page, limit },
    });
  } catch (err) { next(err); }
});

router.post('/items', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const {
      name, description, price, categoryId, imageUrl,
      isVegetarian, isVeg, isSpicy, spiceLevel, calories, tags, dietary,
      preparationTime, displayOrder, dailyLimit,
    } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ message: 'name and price are required' });
    }

    const priceCents = Math.round(parseFloat(price) * 100);
    const isVeg_ = isVegetarian ?? isVeg ?? false;

    const result = await pool.query(
      `INSERT INTO menu_items
         (name, description, price_cents, category_id, image_url,
          is_vegetarian, is_spicy, spice_level, calories, tags, dietary,
          preparation_time, display_order, daily_limit)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING id`,
      [
        name, description || null, priceCents, categoryId || null, imageUrl || null,
        isVeg_, isSpicy || false, spiceLevel || null, calories || null,
        JSON.stringify(tags || []), JSON.stringify(dietary || []),
        preparationTime || 15, displayOrder || 0,
        dailyLimit != null ? parseInt(dailyLimit, 10) : null,
      ]
    );

    const item = await pool.query(
      `SELECT ${ITEM_SELECT} FROM menu_items mi LEFT JOIN menu_categories mc ON mc.id = mi.category_id WHERE mi.id = $1`,
      [result.rows[0].id]
    );
    res.status(201).json({ data: item.rows[0] });
  } catch (err) { next(err); }
});

router.put('/items/:id', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const {
      name, description, price, categoryId, imageUrl,
      isVegetarian, isVeg, isSpicy, spiceLevel, calories, tags, dietary,
      isAvailable, preparationTime, displayOrder, dailyLimit,
    } = req.body;

    const priceCents    = price != null ? Math.round(parseFloat(price) * 100) : undefined;
    const isVeg_        = isVegetarian ?? isVeg;
    const dailyLimitVal = dailyLimit !== undefined
      ? (dailyLimit === null || dailyLimit === '' ? null : parseInt(dailyLimit, 10))
      : undefined;

    const result = await pool.query(
      `UPDATE menu_items
       SET name             = COALESCE($1,  name),
           description      = COALESCE($2,  description),
           price_cents      = COALESCE($3,  price_cents),
           category_id      = COALESCE($4,  category_id),
           image_url        = COALESCE($5,  image_url),
           is_vegetarian    = COALESCE($6,  is_vegetarian),
           is_spicy         = COALESCE($7,  is_spicy),
           spice_level      = COALESCE($8,  spice_level),
           calories         = COALESCE($9,  calories),
           tags             = COALESCE($10, tags),
           dietary          = COALESCE($11, dietary),
           is_available     = COALESCE($12, is_available),
           preparation_time = COALESCE($13, preparation_time),
           display_order    = COALESCE($14, display_order),
           daily_limit      = COALESCE($15, daily_limit),
           updated_at       = NOW()
       WHERE id = $16
       RETURNING id`,
      [
        name, description, priceCents, categoryId, imageUrl,
        isVeg_, isSpicy, spiceLevel, calories,
        tags     ? JSON.stringify(tags)     : null,
        dietary  ? JSON.stringify(dietary)  : null,
        isAvailable, preparationTime, displayOrder,
        dailyLimitVal,
        req.params.id,
      ]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Item not found' });

    const item = await pool.query(
      `SELECT ${ITEM_SELECT} FROM menu_items mi LEFT JOIN menu_categories mc ON mc.id = mi.category_id WHERE mi.id = $1`,
      [result.rows[0].id]
    );
    res.json({ data: item.rows[0] });
  } catch (err) { next(err); }
});

router.put('/items/:id/toggle-availability', async (req, res, next) => {
  try {
    // If re-enabling a daily-limited item, also reset its sold_today
    await pool.query(`
      UPDATE menu_items
      SET is_available    = NOT is_available,
          sold_today      = CASE WHEN NOT is_available AND daily_limit IS NOT NULL THEN 0 ELSE sold_today END,
          sold_today_date = CASE WHEN NOT is_available AND daily_limit IS NOT NULL THEN CURRENT_DATE ELSE sold_today_date END,
          updated_at      = NOW()
      WHERE id = $1
    `, [req.params.id]);

    const result = await pool.query(
      `SELECT id, name, is_available AS "isAvailable", daily_limit AS "dailyLimit",
              CASE WHEN sold_today_date = CURRENT_DATE THEN sold_today ELSE 0 END AS "soldToday"
       FROM menu_items WHERE id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.delete('/items/:id', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const result = await pool.query('DELETE FROM menu_items WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    res.json({ message: 'Item deleted' });
  } catch (err) { next(err); }
});

// ── Daily limit reset endpoint ──────────────────────────────────────────────
// POST /api/admin/menu/items/reset-daily  — resets sold_today for all items
// and re-enables items that were auto-hidden by a daily limit.

router.post('/items/reset-daily', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const result = await pool.query(`
      UPDATE menu_items
      SET sold_today      = 0,
          sold_today_date = CURRENT_DATE,
          is_available    = CASE WHEN daily_limit IS NOT NULL THEN true ELSE is_available END,
          updated_at      = NOW()
      WHERE daily_limit IS NOT NULL
      RETURNING id, name, is_available AS "isAvailable"
    `);
    res.json({ data: result.rows, message: `Reset ${result.rows.length} items` });
  } catch (err) { next(err); }
});

module.exports = router;
