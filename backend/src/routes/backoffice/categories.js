const { Router } = require('express');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');

const router = Router();
router.use(verifyAdmin);

const CAT_SELECT = `
  mc.id,
  mc.name,
  mc.description,
  mc.image_url            AS "imageUrl",
  mc.icon,
  mc.display_order        AS "displayOrder",
  mc.is_active            AS "isActive",
  mc.parent_category_id   AS "parentCategoryId",
  pc.name                 AS "parentCategoryName",
  mc.created_at           AS "createdAt",
  mc.updated_at           AS "updatedAt",
  (SELECT COUNT(*)::int FROM menu_items mi WHERE mi.category_id = mc.id) AS "itemCount"
`;

// GET /api/backoffice/categories
router.get('/', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT ${CAT_SELECT}
      FROM menu_categories mc
      LEFT JOIN menu_categories pc ON pc.id = mc.parent_category_id
      ORDER BY mc.display_order ASC, mc.name ASC
    `);
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

// POST /api/backoffice/categories
router.post('/', async (req, res, next) => {
  try {
    const { name, description, imageUrl, icon, displayOrder, parentCategoryId, isActive } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'name is required' });

    const { rows } = await pool.query(
      `INSERT INTO menu_categories
         (name, description, image_url, icon, display_order, parent_category_id, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id`,
      [name.trim(), description || null, imageUrl || null, icon || null,
       displayOrder ?? 0, parentCategoryId || null, isActive !== false]
    );

    const cat = await pool.query(
      `SELECT ${CAT_SELECT}
       FROM menu_categories mc
       LEFT JOIN menu_categories pc ON pc.id = mc.parent_category_id
       WHERE mc.id = $1`,
      [rows[0].id]
    );
    res.status(201).json({ data: cat.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Category name already exists' });
    next(err);
  }
});

// PUT /api/backoffice/categories/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { name, description, imageUrl, icon, displayOrder, parentCategoryId, isActive } = req.body;

    // Prevent circular parent reference
    if (parentCategoryId === req.params.id) {
      return res.status(400).json({ message: 'A category cannot be its own parent' });
    }

    const { rows } = await pool.query(
      `UPDATE menu_categories
       SET name               = COALESCE($1, name),
           description        = COALESCE($2, description),
           image_url          = COALESCE($3, image_url),
           icon               = COALESCE($4, icon),
           display_order      = COALESCE($5, display_order),
           parent_category_id = $6,
           is_active          = COALESCE($7, is_active),
           updated_at         = NOW()
       WHERE id = $8
       RETURNING id`,
      [name?.trim(), description, imageUrl, icon, displayOrder,
       parentCategoryId || null, isActive, req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Category not found' });

    const cat = await pool.query(
      `SELECT ${CAT_SELECT}
       FROM menu_categories mc
       LEFT JOIN menu_categories pc ON pc.id = mc.parent_category_id
       WHERE mc.id = $1`,
      [rows[0].id]
    );
    res.json({ data: cat.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Category name already exists' });
    next(err);
  }
});

// DELETE /api/backoffice/categories/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { rows: [{ count }] } = await pool.query(
      'SELECT COUNT(*)::int AS count FROM menu_items WHERE category_id = $1',
      [req.params.id]
    );
    if (count > 0) {
      return res.status(409).json({
        message: `Cannot delete: ${count} item(s) belong to this category. Move or delete them first.`,
      });
    }

    const { rows } = await pool.query(
      'DELETE FROM menu_categories WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Category not found' });
    res.json({ message: 'Category deleted successfully' });
  } catch (err) { next(err); }
});

module.exports = router;
