const crypto = require('crypto');
const express = require('express');
const QRCode = require('qrcode');
const { pool } = require('../db');
const { verifyAdmin } = require('../middleware/auth');

const router = express.Router();
const TOKEN_BYTES = 24;

router.use((req, _res, next) => {
  const baseUrl = req.baseUrl || '';
  const isTableAlias =
    baseUrl.endsWith('/admin/tables') || baseUrl.endsWith('/backoffice/tables');

  if (isTableAlias) {
    req.url = `/tables${req.url === '/' ? '' : req.url}`;
  }

  next();
});

function getPublicBaseUrl(req) {
  const configured = process.env.PUBLIC_APP_URL || process.env.APP_BASE_URL;
  if (configured) return configured.replace(/\/+$/, '');

  const protocol = req.get('x-forwarded-proto') || req.protocol;
  const host = req.get('x-forwarded-host') || req.get('host');
  return `${protocol}://${host}`;
}

function createQrToken() {
  return crypto.randomBytes(TOKEN_BYTES).toString('base64url');
}

function buildQrUrl(req, token) {
  return `${getPublicBaseUrl(req)}/dinein?token=${encodeURIComponent(token)}`;
}

function mapTable(row) {
  return {
    id: Number(row.id),
    tableName: row.table_name,
    qrToken: row.qr_token,
    qrUrl: row.qr_url,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

async function generateUniqueToken() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const token = createQrToken();
    const exists = await pool.query(
      'SELECT 1 FROM restaurant_tables WHERE qr_token = $1',
      [token]
    );
    if (exists.rows.length === 0) return token;
  }
  throw new Error('Unable to generate a unique QR token');
}

async function getTable(id) {
  const result = await pool.query(
    `SELECT id, table_name, qr_token, qr_url, is_active, created_at, updated_at
     FROM restaurant_tables
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

function normalizeTableId(req) {
  return req.params.id || req.params.tableId;
}

async function createQrDataUrl(qrUrl) {
  return QRCode.toDataURL(qrUrl, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 512,
    color: { dark: '#111111', light: '#FFFFFF' },
  });
}

router.post('/validate-table', async (req, res, next) => {
  try {
    const token = String(req.body?.token || '').trim();
    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'QR token is required',
      });
    }

    const result = await pool.query(
      `SELECT id, table_name, qr_token, qr_url, is_active
       FROM restaurant_tables
       WHERE qr_token = $1`,
      [token]
    );

    const table = result.rows[0];
    if (!table || !table.is_active) {
      return res.status(404).json({
        success: false,
        message: 'Invalid or inactive table QR code',
      });
    }

    return res.json({
      success: true,
      table_id: Number(table.id),
      table_name: table.table_name,
      table: {
        id: Number(table.id),
        tableName: table.table_name,
        qrToken: table.qr_token,
        qrUrl: table.qr_url,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/tables', verifyAdmin, async (req, res, next) => {
  try {
    const tableName = String(req.body?.tableName || req.body?.table_name || '').trim();
    if (!tableName) {
      return res.status(400).json({ message: 'tableName is required' });
    }

    const token = await generateUniqueToken();
    const qrUrl = buildQrUrl(req, token);

    const result = await pool.query(
      `INSERT INTO restaurant_tables (table_name, qr_token, qr_url, is_active)
       VALUES ($1, $2, $3, true)
       RETURNING id, table_name, qr_token, qr_url, is_active, created_at, updated_at`,
      [tableName, token, qrUrl]
    );

    const table = mapTable(result.rows[0]);
    return res.status(201).json({
      success: true,
      data: {
        ...table,
        qrImageBase64: await createQrDataUrl(table.qrUrl),
      },
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ message: 'A table with this token already exists' });
    }
    next(err);
  }
});

router.get('/tables', verifyAdmin, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, table_name, qr_token, qr_url, is_active, created_at, updated_at
       FROM restaurant_tables
       ORDER BY id ASC`
    );

    res.json({ success: true, data: result.rows.map(mapTable) });
  } catch (err) {
    next(err);
  }
});

router.patch('/tables/:id', verifyAdmin, async (req, res, next) => {
  try {
    const tableName = req.body?.tableName ?? req.body?.table_name;
    const isActive = req.body?.isActive ?? req.body?.is_active;
    const updates = [];
    const params = [];

    if (tableName !== undefined) {
      const normalizedName = String(tableName).trim();
      if (!normalizedName) {
        return res.status(400).json({ message: 'tableName cannot be empty' });
      }
      params.push(normalizedName);
      updates.push(`table_name = $${params.length}`);
    }

    if (isActive !== undefined) {
      params.push(Boolean(isActive));
      updates.push(`is_active = $${params.length}`);
    }

    if (updates.length === 0) {
      return res.status(400).json({ message: 'No supported fields to update' });
    }

    params.push(normalizeTableId(req));
    const result = await pool.query(
      `UPDATE restaurant_tables
       SET ${updates.join(', ')}, updated_at = NOW()
       WHERE id = $${params.length}
       RETURNING id, table_name, qr_token, qr_url, is_active, created_at, updated_at`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Table not found' });
    }

    res.json({ success: true, data: mapTable(result.rows[0]) });
  } catch (err) {
    next(err);
  }
});

router.post('/tables/:id/generate-qr', verifyAdmin, async (req, res, next) => {
  try {
    const table = await getTable(normalizeTableId(req));
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }

    return res.json({
      success: true,
      data: {
        ...mapTable(table),
        qrImageBase64: await createQrDataUrl(table.qr_url),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/tables/:id/qr/download', verifyAdmin, async (req, res, next) => {
  try {
    const table = await getTable(normalizeTableId(req));
    if (!table) {
      return res.status(404).json({ message: 'Table not found' });
    }

    const svg = await QRCode.toString(table.qr_url, {
      type: 'svg',
      errorCorrectionLevel: 'M',
      margin: 2,
      width: 768,
    });

    const filename = `${table.table_name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'table'}-qr.svg`;
    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(svg);
  } catch (err) {
    next(err);
  }
});

// GET /api/dinein/cafe-qr — returns a QR for the café entrance (no table required)
// The QR URL is: {PUBLIC_APP_URL}/order?mode=select
// This is a public endpoint
router.get('/cafe-qr', async (req, res, next) => {
  try {
    const url = `${getPublicBaseUrl(req)}/order?mode=select`;
    const qrSvg = await QRCode.toString(url, { type: 'svg', width: 512, margin: 2 });
    // Also return as base64 PNG for display
    const qrPng = await QRCode.toDataURL(url, { width: 300, margin: 2 });
    res.json({ data: { url, qrSvg, qrPng } });
  } catch (err) { next(err); }
});

// GET /api/dinein/cafe-qr/download — download as SVG
router.get('/cafe-qr/download', async (req, res, next) => {
  try {
    const url = `${getPublicBaseUrl(req)}/order?mode=select`;
    const qrSvg = await QRCode.toString(url, { type: 'svg', width: 768, margin: 3, errorCorrectionLevel: 'M' });
    res.set('Content-Type', 'image/svg+xml');
    res.set('Content-Disposition', 'attachment; filename="le-frais-order-qr.svg"');
    res.send(qrSvg);
  } catch (err) { next(err); }
});

module.exports = router;
