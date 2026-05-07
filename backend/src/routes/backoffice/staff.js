const express  = require('express');
const bcrypt   = require('bcrypt');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');

const router = express.Router();
router.use(verifyAdmin);

const ROLES = ['owner', 'manager', 'cashier', 'chef', 'waiter'];

// GET /api/backoffice/staff
router.get('/', async (req, res, next) => {
  try {
    const { search } = req.query;
    const params = [];
    const where  = search
      ? (params.push(`%${search}%`), `WHERE name ILIKE $1 OR email ILIKE $1`)
      : '';

    const { rows } = await pool.query(
      `SELECT id, name, email, role, phone, is_active, last_login, created_at
       FROM admin_users ${where} ORDER BY created_at DESC`,
      params
    );
    res.json({ data: rows });
  } catch (err) { next(err); }
});

// POST /api/backoffice/staff  — create new staff member
router.post('/', async (req, res, next) => {
  try {
    const { name, email, password, role, phone } = req.body;
    if (!name || !email || !password) return res.status(400).json({ error: 'name, email and password are required' });
    if (role && !ROLES.includes(role)) return res.status(400).json({ error: `role must be one of: ${ROLES.join(', ')}` });

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO admin_users (name, email, password_hash, role, phone)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, name, email, role, phone, is_active, created_at`,
      [name, email.toLowerCase(), hash, role || 'cashier', phone || null]
    );
    res.status(201).json({ data: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email already in use' });
    next(err);
  }
});

// PUT /api/backoffice/staff/:id
router.put('/:id', async (req, res, next) => {
  try {
    const { name, role, phone, is_active } = req.body;
    if (role && !ROLES.includes(role)) return res.status(400).json({ error: `Invalid role` });

    const { rows } = await pool.query(
      `UPDATE admin_users
       SET name      = COALESCE($1, name),
           role      = COALESCE($2, role),
           phone     = COALESCE($3, phone),
           is_active = COALESCE($4, is_active),
           updated_at = NOW()
       WHERE id = $5
       RETURNING id, name, email, role, phone, is_active`,
      [name || null, role || null, phone || null, is_active ?? null, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ error: 'Staff member not found' });
    res.json({ data: rows[0] });
  } catch (err) { next(err); }
});

// POST /api/backoffice/staff/:id/reset-password
router.post('/:id/reset-password', async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });

    const hash = await bcrypt.hash(newPassword, 10);
    const { rowCount } = await pool.query(
      `UPDATE admin_users SET password_hash = $1, updated_at = NOW() WHERE id = $2`,
      [hash, req.params.id]
    );
    if (!rowCount) return res.status(404).json({ error: 'Staff member not found' });
    res.json({ success: true });
  } catch (err) { next(err); }
});

// DELETE /api/backoffice/staff/:id  — soft-deactivate
router.delete('/:id', async (req, res, next) => {
  try {
    if (req.params.id === req.user?.userId) return res.status(400).json({ error: 'Cannot deactivate your own account' });
    const { rowCount } = await pool.query(
      `UPDATE admin_users SET is_active = false, updated_at = NOW() WHERE id = $1`,
      [req.params.id]
    );
    if (!rowCount) return res.status(404).json({ error: 'Staff member not found' });
    res.json({ success: true });
  } catch (err) { next(err); }
});

module.exports = router;
