const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { WebSocketServer } = require('ws');

const { pool } = require('./db');
const { config } = require('./config');

// ── Startup migrations ─────────────────────────────────────────────────────
// Runs any .sql files from db/init/ that haven't been recorded in
// schema_migrations yet.  Safe to call on every restart.

async function runMigrations() {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const initDir = path.join(__dirname, '../db/init');
    if (!fs.existsSync(initDir)) return;

    const files = fs.readdirSync(initDir)
      .filter(f => f.endsWith('.sql'))
      .sort();

    const { rows: applied } = await pool.query(
      'SELECT filename FROM schema_migrations'
    );
    const appliedSet = new Set(applied.map(r => r.filename));

    for (const file of files) {
      if (appliedSet.has(file)) continue;
      const sql = fs.readFileSync(path.join(initDir, file), 'utf8');
      try {
        await pool.query(sql);
        await pool.query(
          'INSERT INTO schema_migrations (filename) VALUES ($1) ON CONFLICT DO NOTHING',
          [file]
        );
        console.log(`  ✓ migration applied: ${file}`);
      } catch (err) {
        console.warn(`  ⚠ migration skipped (${file}): ${err.message}`);
      }
    }
  } catch (err) {
    console.warn('Migration runner error:', err.message);
  }
}
const { errorHandler } = require('./middleware/errorHandler');

// ── Route modules ──────────────────────────────────────────────────────────
const ordersRouter = require('./routes/orders');
const menuRouter = require('./routes/menu');
const posRouter = require('./routes/pos');
const authRouter = require('./routes/auth');
const customersRouter = require('./routes/customers');
const paymentsRouter = require('./routes/payments');
const deliveryRouter = require('./routes/delivery');
const { router: discountsRouter } = require('./routes/discounts');
const { router: reviewsRouter } = require('./routes/reviews');
const { router: loyaltyRouter } = require('./routes/loyalty');
const notificationsRouter = require('./routes/notifications');
const supportRouter = require('./routes/support');
const dineinRouter = require('./routes/dinein');

const adminMenuRouter = require('./routes/admin/menu');
const adminKdsRouter = require('./routes/admin/kds');
const adminDeliveryRouter = require('./routes/admin/delivery');
const adminAnalyticsRouter = require('./routes/admin/analytics');
const adminSupportRouter = require('./routes/admin/support');
const adminUsersRouter = require('./routes/admin/users');

// ── Backoffice route modules ───────────────────────────────────────────────
const backofficeCategories   = require('./routes/backoffice/categories');
const backofficeItems        = require('./routes/backoffice/items');
const backofficeAnalytics    = require('./routes/backoffice/analytics');
const backofficeUploads      = require('./routes/backoffice/uploads');
const backofficeIntegrations = require('./routes/backoffice/integrations');
const backofficeStaff        = require('./routes/backoffice/staff');
const backofficeCustomers    = require('./routes/backoffice/customers');
const backofficeDiscounts    = require('./routes/backoffice/discounts');
const backofficeReviews      = require('./routes/backoffice/reviews');
const backofficeSettings       = require('./routes/backoffice/settings');
const backofficeModifierGroups = require('./routes/backoffice/modifierGroups');

const webhookSwiggy = require('./routes/webhooks/swiggy');
const webhookZomato = require('./routes/webhooks/zomato');

const { addOrderClient, removeOrderClient, addKdsClient, removeKdsClient } =
  require('./websockets/orderBroadcaster');

// ── App setup ──────────────────────────────────────────────────────────────

const app = express();

app.use(cors({ origin: '*' }));
app.use(express.json({ limit: '10mb' }));

// ── Static file serving (uploaded images) ─────────────────────────────────
app.use('/uploads', express.static(path.join(__dirname, '../../uploads')));

// ── Health ─────────────────────────────────────────────────────────────────

app.get('/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', db: 'connected', timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(503).json({ status: 'error', db: 'disconnected', error: err.message });
  }
});

// ── Public routes (no auth needed) ────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/menu', menuRouter);
app.use('/api/pos', posRouter);
app.use('/api/discounts', discountsRouter);
app.use('/api/dinein', dineinRouter);

// ── Customer routes ────────────────────────────────────────────────────────
app.use('/api/customer', customersRouter);
app.use('/api/customer', loyaltyRouter);   // GET /api/customer/loyalty
app.use('/api/orders', loyaltyRouter);     // POST /api/orders/:orderId/redeem-loyalty  |  /earn-loyalty
app.use('/api/orders', ordersRouter);
app.use('/api/payments', paymentsRouter);
app.use('/api/delivery', deliveryRouter);
app.use('/api/reviews', reviewsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/support', supportRouter);

// ── Admin routes ───────────────────────────────────────────────────────────
app.use('/api/admin/menu', adminMenuRouter);
app.use('/api/admin/kds', adminKdsRouter);
app.use('/api/admin/delivery', adminDeliveryRouter);
app.use('/api/admin/analytics', adminAnalyticsRouter);
app.use('/api/admin/support', adminSupportRouter);
app.use('/api/admin/users', adminUsersRouter);
app.use('/api/admin/tables', dineinRouter);

// Admin notification send (proxied through notifications router)
app.use('/api/admin/notifications', notificationsRouter);

// ── Backoffice routes ──────────────────────────────────────────────────────
app.use('/api/backoffice/categories',         backofficeCategories);
app.use('/api/backoffice/items',              backofficeItems);
app.use('/api/backoffice/analytics',          backofficeAnalytics);
app.use('/api/backoffice/uploads',            backofficeUploads);
app.use('/api/backoffice/integrations',       backofficeIntegrations);
app.use('/api/backoffice/staff',              backofficeStaff);
app.use('/api/backoffice/customers',          backofficeCustomers);
app.use('/api/backoffice/discounts',          backofficeDiscounts);
app.use('/api/backoffice/reviews',            backofficeReviews);
app.use('/api/backoffice/settings',           backofficeSettings);
app.use('/api/backoffice/modifier-groups',    backofficeModifierGroups);
app.use('/api/backoffice/tables',             dineinRouter);

// ── Aggregator webhooks (public — no auth, verified by HMAC) ─────────────────
app.use('/api/webhooks/swiggy',  webhookSwiggy);
app.use('/api/webhooks/zomato',  webhookZomato);

// ── 404 fallback ───────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ message: `Route ${req.method} ${req.path} not found` });
});

// ── Error handler (must be last) ───────────────────────────────────────────
app.use(errorHandler);

// ── HTTP server (needed for WebSocket upgrade) ─────────────────────────────

const server = http.createServer(app);

// ── WebSocket server ───────────────────────────────────────────────────────

const wss = new WebSocketServer({ noServer: true });

server.on('upgrade', (req, socket, head) => {
  const url = new URL(req.url, `http://localhost:${config.port}`);
  const pathname = url.pathname;

  // Order tracking: /api/orders/:orderId/stream
  const orderMatch = pathname.match(/^\/api\/orders\/([^/]+)\/stream$/);
  // KDS: /api/admin/kds/stream
  const kdsMatch = pathname === '/api/admin/kds/stream';

  if (!orderMatch && !kdsMatch) {
    socket.write('HTTP/1.1 404 Not Found\r\n\r\n');
    socket.destroy();
    return;
  }

  // Authenticate via token query param
  const token = url.searchParams.get('token');
  if (!token) {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
    return;
  }

  let decoded;
  try {
    decoded = jwt.verify(token, config.jwt.secret);
  } catch (_) {
    socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
    socket.destroy();
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => {
    if (orderMatch) {
      const orderId = orderMatch[1];
      addOrderClient(orderId, ws);

      // Send current order status immediately on connect
      pool.query(
        `SELECT id AS "orderId", status, updated_at AS "statusUpdatedAt" FROM orders WHERE id = $1`,
        [orderId]
      ).then((result) => {
        if (result.rows.length > 0 && ws.readyState === 1) {
          ws.send(JSON.stringify({ type: 'STATUS', ...result.rows[0] }));
        }
      }).catch(() => {});

      ws.on('close', () => removeOrderClient(orderId, ws));
      ws.on('error', () => removeOrderClient(orderId, ws));

    } else if (kdsMatch) {
      // KDS only for admin/chef
      if (decoded.userType !== 'admin') {
        ws.close(4003, 'Admin only');
        return;
      }
      addKdsClient(ws);
      ws.on('close', () => removeKdsClient(ws));
      ws.on('error', () => removeKdsClient(ws));
    }
  });
});

// ── Start ──────────────────────────────────────────────────────────────────

runMigrations().then(() => {
  server.listen(config.port, () => {
    console.log(`✅ Le Frais API running on http://localhost:${config.port}`);
    console.log(`   Health:    http://localhost:${config.port}/health`);
    console.log(`   API:       http://localhost:${config.port}/api`);
    console.log(`   WS Orders: ws://localhost:${config.port}/api/orders/:id/stream?token=...`);
    console.log(`   WS KDS:    ws://localhost:${config.port}/api/admin/kds/stream?token=...`);
  });
});
