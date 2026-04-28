const { Router } = require('express');
const { pool } = require('../../db');
const { verifyAdmin, verifyAdminRole } = require('../../middleware/auth');

const router = Router();

// All routes require admin auth
router.use(verifyAdmin);

// ── Categories ─────────────────────────────────────────────────────────────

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
       SET name         = COALESCE($1, name),
           description  = COALESCE($2, description),
           image_url    = COALESCE($3, image_url),
           display_order = COALESCE($4, display_order),
           is_active    = COALESCE($5, is_active),
           updated_at   = NOW()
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

// ── Menu Items ─────────────────────────────────────────────────────────────

router.get('/items', async (req, res, next) => {
  try {
    const { categoryId, isAvailable } = req.query;
    const conditions = [];
    const params = [];

    if (categoryId) { params.push(categoryId); conditions.push(`mi.category_id = $${params.length}`); }
    if (isAvailable !== undefined) { params.push(isAvailable === 'true'); conditions.push(`mi.is_available = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT mi.*, mc.name AS "categoryName"
       FROM menu_items mi
       LEFT JOIN menu_categories mc ON mc.id = mi.category_id
       ${where}
       ORDER BY mi.display_order ASC, mi.name ASC`,
      params
    );
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

router.post('/items', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const {
      name, description, price, categoryId, imageUrl,
      isVegetarian, isSpicy, spiceLevel, calories, tags, dietary,
      preparationTime, displayOrder,
    } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ message: 'name and price are required' });
    }

    // price in rupees → store as paise
    const priceCents = Math.round(parseFloat(price) * 100);

    const result = await pool.query(
      `INSERT INTO menu_items
         (name, description, price_cents, category_id, image_url,
          is_vegetarian, is_spicy, spice_level, calories, tags, dietary,
          preparation_time, display_order)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
       RETURNING *`,
      [
        name, description || null, priceCents, categoryId || null, imageUrl || null,
        isVegetarian || false, isSpicy || false, spiceLevel || null, calories || null,
        JSON.stringify(tags || []), JSON.stringify(dietary || []),
        preparationTime || 15, displayOrder || 0,
      ]
    );
    res.status(201).json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.put('/items/:id', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const {
      name, description, price, categoryId, imageUrl,
      isVegetarian, isSpicy, spiceLevel, calories, tags, dietary,
      isAvailable, preparationTime, displayOrder,
    } = req.body;

    const priceCents = price !== undefined ? Math.round(parseFloat(price) * 100) : undefined;

    const result = await pool.query(
      `UPDATE menu_items
       SET name            = COALESCE($1, name),
           description     = COALESCE($2, description),
           price_cents     = COALESCE($3, price_cents),
           category_id     = COALESCE($4, category_id),
           image_url       = COALESCE($5, image_url),
           is_vegetarian   = COALESCE($6, is_vegetarian),
           is_spicy        = COALESCE($7, is_spicy),
           spice_level     = COALESCE($8, spice_level),
           calories        = COALESCE($9, calories),
           tags            = COALESCE($10, tags),
           dietary         = COALESCE($11, dietary),
           is_available    = COALESCE($12, is_available),
           preparation_time = COALESCE($13, preparation_time),
           display_order   = COALESCE($14, display_order),
           updated_at      = NOW()
       WHERE id = $15
       RETURNING *`,
      [
        name, description, priceCents, categoryId, imageUrl,
        isVegetarian, isSpicy, spiceLevel, calories,
        tags ? JSON.stringify(tags) : null,
        dietary ? JSON.stringify(dietary) : null,
        isAvailable, preparationTime, displayOrder, req.params.id,
      ]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.put('/items/:id/toggle-availability', async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE menu_items SET is_available = NOT is_available, updated_at = NOW()
       WHERE id = $1
       RETURNING id, name, is_available AS "isAvailable"`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.delete('/items/:id', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM menu_items WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    res.json({ message: 'Item deleted' });
  } catch (err) { next(err); }
});

module.exports = router;
