const { Router } = require('express');
const { pool } = require('../../db');
const { verifyAdminRole, verifyAdmin } = require('../../middleware/auth');
const { hashPassword } = require('../../services/authService');

const router = Router();
router.use(verifyAdmin);

// GET /api/admin/users — list all admin users
router.get('/', verifyAdminRole('owner'), async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, email, name, role, phone, is_active AS "isActive",
              last_login AS "lastLogin", created_at AS "createdAt"
       FROM admin_users ORDER BY name ASC`
    );
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

// PUT /api/admin/users/:id
router.put('/:id', verifyAdminRole('owner'), async (req, res, next) => {
  try {
    const { name, role, phone, isActive } = req.body;
    const result = await pool.query(
      `UPDATE admin_users
       SET name = COALESCE($1, name), role = COALESCE($2, role),
           phone = COALESCE($3, phone), is_active = COALESCE($4, is_active),
           updated_at = NOW()
       WHERE id = $5
       RETURNING id, email, name, role, phone, is_active AS "isActive"`,
      [name, role, phone, isActive, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'User not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

// POST /api/admin/users/:id/reset-password
router.post('/:id/reset-password', verifyAdminRole('owner'), async (req, res, next) => {
  try {
    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'newPassword must be at least 6 characters' });
    }

    const hash = await hashPassword(newPassword);
    await pool.query(
      'UPDATE admin_users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [hash, req.params.id]
    );
    res.json({ message: 'Password reset successfully' });
  } catch (err) { next(err); }
});

// DELETE /api/admin/users/:id (deactivate, not hard delete)
router.delete('/:id', verifyAdminRole('owner'), async (req, res, next) => {
  try {
    if (req.params.id === req.user.userId) {
      return res.status(400).json({ message: 'Cannot deactivate your own account' });
    }
    await pool.query(
      'UPDATE admin_users SET is_active = false, updated_at = NOW() WHERE id = $1',
      [req.params.id]
    );
    res.json({ message: 'User deactivated' });
  } catch (err) { next(err); }
});

// GET /api/admin/customers — list customers (for support/admin)
router.get('/customers', async (req, res, next) => {
  try {
    const { search, limit = 50, offset = 0 } = req.query;
    const params = [];
    let where = '';

    if (search) {
      params.push(`%${search}%`);
      where = `WHERE email ILIKE $1 OR phone ILIKE $1 OR first_name ILIKE $1 OR last_name ILIKE $1`;
    }

    const result = await pool.query(
      `SELECT id, email, phone, first_name AS "firstName", last_name AS "lastName",
              loyalty_points AS "loyaltyPoints", is_active AS "isActive",
              last_login AS "lastLogin", created_at AS "createdAt"
       FROM customers ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
      [...params, parseInt(limit, 10), parseInt(offset, 10)]
    );
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

module.exports = router;
