const { Router } = require('express');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');

const router = Router();
router.use(verifyAdmin);

const GROUP_SELECT = `
  id, name,
  selection_type  AS "selectionType",
  is_required     AS "isRequired",
  min_selections  AS "minSelections",
  max_selections  AS "maxSelections",
  display_order   AS "displayOrder",
  created_at      AS "createdAt",
  updated_at      AS "updatedAt"
`;

const OPTION_SELECT = `
  id,
  group_id        AS "groupId",
  name,
  price_cents     AS "priceCents",
  ROUND(price_cents::numeric / 100, 2) AS price,
  is_default      AS "isDefault",
  is_available    AS "isAvailable",
  display_order   AS "displayOrder"
`;

// ── Option routes first (avoid /:id matching "options") ─────────────────────

// PUT /api/backoffice/modifier-groups/options/:optionId
router.put('/options/:optionId', async (req, res, next) => {
  try {
    const { name, price, isDefault, isAvailable, displayOrder } = req.body;
    const priceCents = price != null ? Math.round(parseFloat(price) * 100) : undefined;

    const { rows } = await pool.query(
      `UPDATE modifier_options
       SET name          = COALESCE($1, name),
           price_cents   = COALESCE($2, price_cents),
           is_default    = COALESCE($3, is_default),
           is_available  = COALESCE($4, is_available),
           display_order = COALESCE($5, display_order)
       WHERE id = $6
       RETURNING ${OPTION_SELECT}`,
      [name?.trim() || null, priceCents, isDefault, isAvailable, displayOrder, req.params.optionId]
    );
    if (!rows.length) return res.status(404).json({ message: 'Option not found' });
    res.json({ data: rows[0] });
  } catch (err) { next(err); }
});

// DELETE /api/backoffice/modifier-groups/options/:optionId
router.delete('/options/:optionId', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM modifier_options WHERE id = $1',
      [req.params.optionId]
    );
    if (!rowCount) return res.status(404).json({ message: 'Option not found' });
    res.json({ success: true });
  } catch (err) { next(err); }
});

// ── Group routes ─────────────────────────────────────────────────────────────

// GET /api/backoffice/modifier-groups
router.get('/', async (req, res, next) => {
  try {
    const { rows: groups } = await pool.query(
      `SELECT ${GROUP_SELECT} FROM modifier_groups ORDER BY display_order ASC, name ASC`
    );
    const { rows: options } = await pool.query(
      `SELECT ${OPTION_SELECT} FROM modifier_options ORDER BY display_order ASC, name ASC`
    );

    const byGroup = {};
    for (const opt of options) {
      if (!byGroup[opt.groupId]) byGroup[opt.groupId] = [];
      byGroup[opt.groupId].push(opt);
    }

    const data = groups.map((g) => ({ ...g, options: byGroup[g.id] || [] }));
    res.json({ data, total: groups.length });
  } catch (err) { next(err); }
});

// POST /api/backoffice/modifier-groups
router.post('/', async (req, res, next) => {
  try {
    const {
      name, selectionType = 'multi', isRequired = false,
      minSelections = 0, maxSelections, displayOrder = 0,
    } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'name is required' });

    const { rows } = await pool.query(
      `INSERT INTO modifier_groups
         (name, selection_type, is_required, min_selections, max_selections, display_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${GROUP_SELECT}`,
      [name.trim(), selectionType, isRequired, minSelections, maxSelections || null, displayOrder]
    );
    res.status(201).json({ data: { ...rows[0], options: [] } });
  } catch (err) { next(err); }
});

// GET /api/backoffice/modifier-groups/:id/items — items linked to this group
router.get('/:id/items', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT mi.id, mi.name, mi.short_code AS "shortCode",
              ROUND(mi.price_cents::numeric / 100, 2) AS price,
              mc.name AS "categoryName"
       FROM item_modifier_groups img
       JOIN menu_items mi ON mi.id = img.item_id
       LEFT JOIN menu_categories mc ON mc.id = mi.category_id
       WHERE img.group_id = $1
       ORDER BY mc.display_order ASC, mi.name ASC`,
      [req.params.id]
    );
    res.json({ data: rows });
  } catch (err) { next(err); }
});

// POST /api/backoffice/modifier-groups/:id/options
router.post('/:id/options', async (req, res, next) => {
  try {
    const { name, price = 0, isDefault = false, isAvailable = true, displayOrder = 0 } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'name is required' });

    const priceCents = Math.round(parseFloat(price) * 100);

    const { rows } = await pool.query(
      `INSERT INTO modifier_options (group_id, name, price_cents, is_default, is_available, display_order)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING ${OPTION_SELECT}`,
      [req.params.id, name.trim(), priceCents, isDefault, isAvailable, displayOrder]
    );
    res.status(201).json({ data: rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/backoffice/modifier-groups/:id
router.put('/:id', async (req, res, next) => {
  try {
    const {
      name, selectionType, isRequired, minSelections, maxSelections, displayOrder,
    } = req.body;

    const maxVal = maxSelections !== undefined
      ? (maxSelections === '' || maxSelections === null ? null : parseInt(maxSelections, 10))
      : undefined;

    const { rows } = await pool.query(
      `UPDATE modifier_groups
       SET name           = COALESCE($1, name),
           selection_type = COALESCE($2, selection_type),
           is_required    = COALESCE($3, is_required),
           min_selections = COALESCE($4, min_selections),
           max_selections = COALESCE($5, max_selections),
           display_order  = COALESCE($6, display_order),
           updated_at     = NOW()
       WHERE id = $7
       RETURNING ${GROUP_SELECT}`,
      [name?.trim() || null, selectionType, isRequired, minSelections, maxVal, displayOrder, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ message: 'Group not found' });
    res.json({ data: rows[0] });
  } catch (err) { next(err); }
});

// DELETE /api/backoffice/modifier-groups/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { rowCount } = await pool.query(
      'DELETE FROM modifier_groups WHERE id = $1',
      [req.params.id]
    );
    if (!rowCount) return res.status(404).json({ message: 'Group not found' });
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
