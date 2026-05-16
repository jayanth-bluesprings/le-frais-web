const { Router } = require('express');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');

const router = Router();
router.use(verifyAdmin);

const ITEM_SELECT = `
  mi.id,
  mi.short_code           AS "shortCode",
  mi.name,
  mi.description,
  mi.price_cents          AS "priceCents",
  ROUND(mi.price_cents::numeric / 100, 2)  AS price,
  mi.cost_cents           AS "costCents",
  ROUND(mi.cost_cents::numeric / 100, 2)   AS cost,
  mi.category_id          AS "categoryId",
  mc.name                 AS "categoryName",
  mc.parent_category_id   AS "parentCategoryId",
  pc.name                 AS "parentCategoryName",
  mi.image_url            AS "imageUrl",
  mi.is_vegetarian        AS "isVeg",
  mi.is_spicy             AS "isSpicy",
  mi.spice_level          AS "spiceLevel",
  mi.calories,
  mi.tags,
  mi.dietary,
  mi.rating,
  mi.rating_count         AS "ratingCount",
  mi.preparation_time     AS "preparationTime",
  mi.is_available         AS "isAvailable",
  mi.is_featured          AS "isFeatured",
  mi.daily_limit          AS "dailyLimit",
  CASE WHEN mi.sold_today_date = CURRENT_DATE THEN mi.sold_today ELSE 0 END AS "soldToday",
  mi.display_order        AS "displayOrder",
  mi.created_at           AS "createdAt",
  mi.updated_at           AS "updatedAt"
`;

const ITEM_JOIN = `
  FROM menu_items mi
  LEFT JOIN menu_categories mc ON mc.id = mi.category_id
  LEFT JOIN menu_categories pc ON pc.id = mc.parent_category_id
`;

// GET /api/backoffice/items?categoryId=&isAvailable=&search=&page=1&limit=50
router.get('/', async (req, res, next) => {
  try {
    const { categoryId, isAvailable, search, page = '1', limit = '50' } = req.query;
    const conditions = [];
    const params = [];

    if (categoryId) {
      params.push(categoryId);
      conditions.push(`mi.category_id = $${params.length}`);
    }
    if (isAvailable !== undefined) {
      params.push(isAvailable === 'true');
      conditions.push(`mi.is_available = $${params.length}`);
    }
    if (search?.trim()) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(mi.name ILIKE $${params.length} OR mi.short_code ILIKE $${params.length})`);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const pageNum = Math.max(1, parseInt(page, 10));
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10)));
    const offset = (pageNum - 1) * limitNum;

    const countParams = [...params];
    params.push(limitNum, offset);

    const [itemsResult, countResult] = await Promise.all([
      pool.query(
        `SELECT ${ITEM_SELECT} ${ITEM_JOIN} ${where}
         ORDER BY mc.display_order ASC, mi.display_order ASC, mi.name ASC
         LIMIT $${params.length - 1} OFFSET $${params.length}`,
        params
      ),
      pool.query(`SELECT COUNT(*)::int AS total ${ITEM_JOIN} ${where}`, countParams),
    ]);

    res.json({
      data: itemsResult.rows,
      meta: {
        total: countResult.rows[0].total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(countResult.rows[0].total / limitNum),
      },
    });
  } catch (err) { next(err); }
});

// GET /api/backoffice/items/:id
router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${ITEM_SELECT} ${ITEM_JOIN} WHERE mi.id = $1`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    res.json({ data: rows[0] });
  } catch (err) { next(err); }
});

// POST /api/backoffice/items
router.post('/', async (req, res, next) => {
  try {
    const {
      name, description, price, cost, categoryId, imageUrl, shortCode,
      isVeg, isSpicy, spiceLevel, calories, tags, dietary,
      preparationTime, displayOrder, dailyLimit, isFeatured,
    } = req.body;

    if (!name?.trim()) return res.status(400).json({ message: 'name is required' });
    if (price == null) return res.status(400).json({ message: 'price is required' });

    const priceCents = Math.round(parseFloat(price) * 100);
    const costCents  = cost ? Math.round(parseFloat(cost) * 100) : 0;

    const { rows } = await pool.query(
      `INSERT INTO menu_items
         (name, description, price_cents, cost_cents, category_id, image_url, short_code,
          is_vegetarian, is_spicy, spice_level, calories, tags, dietary,
          preparation_time, display_order, daily_limit, is_featured)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
       RETURNING id`,
      [
        name.trim(), description || null, priceCents, costCents,
        categoryId || null, imageUrl || null, shortCode || null,
        isVeg ?? false, isSpicy ?? false, spiceLevel || null, calories || null,
        JSON.stringify(tags || []), JSON.stringify(dietary || []),
        preparationTime ?? 15, displayOrder ?? 0,
        dailyLimit != null ? parseInt(dailyLimit, 10) : 10,
        isFeatured ?? false,
      ]
    );

    const item = await pool.query(
      `SELECT ${ITEM_SELECT} ${ITEM_JOIN} WHERE mi.id = $1`,
      [rows[0].id]
    );
    res.status(201).json({ data: item.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Short code already in use' });
    next(err);
  }
});

// PUT /api/backoffice/items/reorder  — bulk update display_order
router.put('/reorder', async (req, res, next) => {
  try {
    const { items } = req.body; // [{ id, displayOrder }]
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'items array is required' });
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      for (const { id, displayOrder } of items) {
        await client.query(
          'UPDATE menu_items SET display_order = $1, updated_at = NOW() WHERE id = $2',
          [displayOrder, id]
        );
      }
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    res.json({ message: 'Order saved' });
  } catch (err) { next(err); }
});

// PUT /api/backoffice/items/:id
router.put('/:id', async (req, res, next) => {
  try {
    const {
      name, description, price, cost, categoryId, imageUrl, shortCode,
      isVeg, isSpicy, spiceLevel, calories, tags, dietary,
      isAvailable, preparationTime, displayOrder, dailyLimit, isFeatured,
    } = req.body;

    const priceCents    = price != null ? Math.round(parseFloat(price) * 100) : undefined;
    const costCents     = cost  != null ? Math.round(parseFloat(cost)  * 100) : undefined;
    const dailyLimitVal = dailyLimit !== undefined
      ? (dailyLimit === null || dailyLimit === '' ? null : parseInt(dailyLimit, 10))
      : undefined;

    const { rows: updated } = await pool.query(
      `UPDATE menu_items
       SET name             = COALESCE($1,  name),
           description      = COALESCE($2,  description),
           price_cents      = COALESCE($3,  price_cents),
           cost_cents       = COALESCE($4,  cost_cents),
           category_id      = COALESCE($5,  category_id),
           image_url        = COALESCE($6,  image_url),
           short_code       = COALESCE($7,  short_code),
           is_vegetarian    = COALESCE($8,  is_vegetarian),
           is_spicy         = COALESCE($9,  is_spicy),
           spice_level      = COALESCE($10, spice_level),
           calories         = COALESCE($11, calories),
           tags             = COALESCE($12, tags),
           dietary          = COALESCE($13, dietary),
           is_available     = COALESCE($14, is_available),
           preparation_time = COALESCE($15, preparation_time),
           display_order    = COALESCE($16, display_order),
           daily_limit      = COALESCE($17, daily_limit),
           is_featured      = COALESCE($18, is_featured),
           updated_at       = NOW()
       WHERE id = $19
       RETURNING id`,
      [
        name?.trim(), description, priceCents, costCents,
        categoryId, imageUrl, shortCode,
        isVeg, isSpicy, spiceLevel, calories,
        tags    ? JSON.stringify(tags)    : null,
        dietary ? JSON.stringify(dietary) : null,
        isAvailable, preparationTime, displayOrder,
        dailyLimitVal, isFeatured,
        req.params.id,
      ]
    );
    if (updated.length === 0) return res.status(404).json({ message: 'Item not found' });

    const item = await pool.query(
      `SELECT ${ITEM_SELECT} ${ITEM_JOIN} WHERE mi.id = $1`,
      [req.params.id]
    );
    res.json({ data: item.rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ message: 'Short code already in use' });
    next(err);
  }
});

// DELETE /api/backoffice/items/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'DELETE FROM menu_items WHERE id = $1 RETURNING id',
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ message: 'Item not found' });
    res.json({ message: 'Item deleted successfully' });
  } catch (err) { next(err); }
});

// POST /api/backoffice/items/bulk-import  (JSON array - from parsed CSV)
router.post('/bulk-import', async (req, res, next) => {
  try {
    const { items } = req.body;
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'items array is required' });
    }

    const results = { imported: 0, failed: [], skipped: 0 };

    for (const item of items) {
      try {
        if (!item.name?.trim() || item.price == null) {
          results.failed.push({ name: item.name || '?', reason: 'Missing name or price' });
          continue;
        }

        // Resolve category by name
        let categoryId = null;
        if (item.category) {
          const catRow = await pool.query(
            'SELECT id FROM menu_categories WHERE LOWER(name) = LOWER($1) LIMIT 1',
            [item.category]
          );
          categoryId = catRow.rows[0]?.id || null;
        }

        const priceCents = Math.round(parseFloat(item.price) * 100);
        await pool.query(
          `INSERT INTO menu_items
             (name, description, price_cents, category_id, image_url,
              is_vegetarian, daily_limit, is_available)
           VALUES ($1,$2,$3,$4,$5,$6,$7,true)
           ON CONFLICT DO NOTHING`,
          [
            item.name.trim(),
            item.description || null,
            priceCents,
            categoryId,
            item.image_url || null,
            item.is_veg === 'true' || item.is_veg === true || false,
            parseInt(item.daily_limit, 10) || 10,
          ]
        );
        results.imported++;
      } catch (rowErr) {
        results.failed.push({ name: item.name || '?', reason: rowErr.message });
      }
    }

    res.json({ data: results });
  } catch (err) { next(err); }
});

module.exports = router;
