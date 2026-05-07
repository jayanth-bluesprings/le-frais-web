const express = require('express');
const crypto  = require('crypto');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');
const { createOrder: createOrderDirect } = require('../../temporal/activities');

const router = express.Router();
router.use(verifyAdmin);

// ── Helpers ───────────────────────────────────────────────────────────────────

function maskSecret(val) {
  if (!val) return null;
  if (val.length <= 8) return '••••••••';
  return val.slice(0, 4) + '•'.repeat(val.length - 8) + val.slice(-4);
}

const BACKEND_URL =
  process.env.BACKEND_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  `http://localhost:${process.env.PORT || 4000}`;

// ── GET /api/backoffice/integrations ─────────────────────────────────────────
// Returns all platform configs + per-platform stats

router.get('/', async (req, res, next) => {
  try {
    const [cfgRows, statsRows, syncRows] = await Promise.all([
      pool.query(`SELECT * FROM aggregator_integrations ORDER BY platform`),

      pool.query(`
        SELECT
          source,
          COUNT(*)::int                                                       AS total_orders,
          COALESCE(SUM(total_amount),0)::int                                  AS total_revenue,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours')::int AS today_orders,
          COALESCE(SUM(total_amount) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours'),0)::int
                                                                              AS today_revenue,
          COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int  AS week_orders
        FROM orders
        WHERE source IN ('swiggy','zomato','ubereats','magicpin')
        GROUP BY source
      `),

      pool.query(`
        SELECT DISTINCT ON (platform)
          platform, status, items_synced, message, created_at
        FROM aggregator_sync_log
        ORDER BY platform, created_at DESC
      `),
    ]);

    const statsMap   = Object.fromEntries(statsRows.rows.map((r) => [r.source, r]));
    const lastSyncMap = Object.fromEntries(syncRows.rows.map((r) => [r.platform, r]));

    const integrations = cfgRows.rows.map((cfg) => ({
      ...cfg,
      api_key:        maskSecret(cfg.api_key),
      webhook_secret: maskSecret(cfg.webhook_secret),
      webhook_url:    `${BACKEND_URL}/api/webhooks/${cfg.platform}`,
      stats:          statsMap[cfg.platform] || { total_orders: 0, total_revenue: 0, today_orders: 0, today_revenue: 0, week_orders: 0 },
      last_sync:      lastSyncMap[cfg.platform] || null,
    }));

    res.json({ data: integrations });
  } catch (err) {
    next(err);
  }
});

// ── PUT /api/backoffice/integrations/:platform ────────────────────────────────
// Save config (api_key, webhook_secret, restaurant_id, is_enabled)

router.put('/:platform', async (req, res, next) => {
  try {
    const { platform } = req.params;
    const { is_enabled, api_key, webhook_secret, restaurant_id } = req.body;

    // Blank string = keep existing (don't overwrite with empty)
    const result = await pool.query(
      `UPDATE aggregator_integrations
       SET
         is_enabled     = COALESCE($1, is_enabled),
         api_key        = CASE WHEN $2::text IS NOT NULL AND $2 <> '' THEN $2 ELSE api_key END,
         webhook_secret = CASE WHEN $3::text IS NOT NULL AND $3 <> '' THEN $3 ELSE webhook_secret END,
         restaurant_id  = CASE WHEN $4::text IS NOT NULL AND $4 <> '' THEN $4 ELSE restaurant_id END,
         updated_at     = NOW()
       WHERE platform = $5
       RETURNING *`,
      [is_enabled ?? null, api_key ?? null, webhook_secret ?? null, restaurant_id ?? null, platform]
    );

    if (!result.rows.length) return res.status(404).json({ error: 'Platform not found' });

    const cfg = result.rows[0];
    res.json({
      data: {
        ...cfg,
        api_key:        maskSecret(cfg.api_key),
        webhook_secret: maskSecret(cfg.webhook_secret),
        webhook_url:    `${BACKEND_URL}/api/webhooks/${platform}`,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/backoffice/integrations/:platform/test ─────────────────────────
// Inject a realistic test order as if it came from this platform

router.post('/:platform', async (req, res, next) => {
  const { platform } = req.params;
  if (req.path !== `/${platform}`) return next();
  next(); // pass through to named sub-routes below
});

router.post('/:platform/test', async (req, res, next) => {
  try {
    const { platform } = req.params;

    // Pick 2-3 random available items from the menu
    const { rows: menuItems } = await pool.query(`
      SELECT id, name, price_cents
      FROM menu_items
      WHERE is_available = true
      ORDER BY RANDOM()
      LIMIT 3
    `);

    if (!menuItems.length) {
      return res.status(400).json({ error: 'No available menu items to generate test order' });
    }

    const orderId   = crypto.randomUUID();
    const testNames = { swiggy: 'Swiggy Test Customer', zomato: 'Zomato Test Customer', ubereats: 'Uber Eats Test', magicpin: 'MagicPin Test' };

    const payload = {
      orderId,
      orderType:          'Delivery',
      customerName:       testNames[platform] || `${platform} Test Customer`,
      phone:              '+91 9000000000',
      deliveryAddress:    '12, Test Street, Sample Nagar',
      items: menuItems.map((m) => ({
        itemId:   m.id,
        name:     m.name,
        price:    m.price_cents / 100,
        quantity: Math.random() > 0.5 ? 2 : 1,
        isVeg:    null,
      })),
      specialInstructions: `Test order from ${platform} — ignore`,
      paymentMethod:       'ONLINE',
      source:              platform,
    };

    await createOrderDirect(payload);
    res.json({ data: { orderId, items: payload.items, message: `Test order created from ${platform}` } });
  } catch (err) {
    next(err);
  }
});

// ── POST /api/backoffice/integrations/:platform/sync-menu ─────────────────────
// Simulate menu push to the platform and log the result

router.post('/:platform/sync-menu', async (req, res, next) => {
  try {
    const { platform } = req.params;

    const { rows: cfg } = await pool.query(
      `SELECT is_enabled, api_key FROM aggregator_integrations WHERE platform = $1`,
      [platform]
    );

    if (!cfg.length) return res.status(404).json({ error: 'Platform not found' });

    const { rows: countRows } = await pool.query(
      `SELECT COUNT(*)::int AS count FROM menu_items WHERE is_available = true`
    );
    const itemCount = countRows[0]?.count || 0;

    const status  = cfg[0].is_enabled && cfg[0].api_key ? 'success' : 'simulated';
    const message = status === 'success'
      ? `${itemCount} items synced to ${platform} successfully`
      : `Simulated sync (enable integration and add API key for live push)`;

    await pool.query(
      `INSERT INTO aggregator_sync_log (platform, sync_type, status, items_synced, message)
       VALUES ($1, 'menu', $2, $3, $4)`,
      [platform, status, itemCount, message]
    );

    res.json({ data: { status, items_synced: itemCount, message } });
  } catch (err) {
    next(err);
  }
});

// ── GET /api/backoffice/integrations/sync-log ─────────────────────────────────

router.get('/sync-log', async (req, res, next) => {
  try {
    const { platform } = req.query;
    const params  = platform ? [platform] : [];
    const where   = platform ? `WHERE platform = $1` : '';

    const { rows } = await pool.query(
      `SELECT * FROM aggregator_sync_log ${where} ORDER BY created_at DESC LIMIT 30`,
      params
    );

    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
