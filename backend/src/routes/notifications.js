const { Router } = require('express');
const { pool } = require('../db');
const { verifyToken, verifyAdminRole } = require('../middleware/auth');

const router = Router();

// POST /api/notifications/subscribe
router.post('/subscribe', verifyToken, async (req, res, next) => {
  try {
    const { deviceToken, deviceType } = req.body;
    if (!deviceToken) {
      return res.status(400).json({ message: 'deviceToken is required' });
    }

    await pool.query(
      `INSERT INTO push_tokens (customer_id, device_token, device_type)
       VALUES ($1, $2, $3)
       ON CONFLICT (customer_id, device_token) DO UPDATE SET is_active = true, updated_at = NOW()`,
      [req.user.userId, deviceToken, deviceType || 'web']
    );

    res.json({ message: 'Subscribed successfully' });
  } catch (err) {
    next(err);
  }
});

// POST /api/notifications/unsubscribe
router.post('/unsubscribe', verifyToken, async (req, res, next) => {
  try {
    const { deviceToken } = req.body;
    await pool.query(
      `UPDATE push_tokens SET is_active = false, updated_at = NOW()
       WHERE customer_id = $1 AND device_token = $2`,
      [req.user.userId, deviceToken]
    );
    res.json({ message: 'Unsubscribed' });
  } catch (err) {
    next(err);
  }
});

// GET /api/notifications
router.get('/', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, title, body, type,
              related_order_id AS "relatedOrderId",
              is_read AS "isRead",
              created_at AS "createdAt",
              read_at AS "readAt"
       FROM notifications
       WHERE customer_id = $1
       ORDER BY created_at DESC
       LIMIT 50`,
      [req.user.userId]
    );
    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

// PUT /api/notifications/:id/mark-read
router.put('/:id/mark-read', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE notifications
       SET is_read = true, read_at = NOW()
       WHERE id = $1 AND customer_id = $2
       RETURNING id, is_read AS "isRead", read_at AS "readAt"`,
      [req.params.id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Notification not found' });
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// PUT /api/notifications/mark-all-read
router.put('/mark-all-read', verifyToken, async (req, res, next) => {
  try {
    await pool.query(
      `UPDATE notifications SET is_read = true, read_at = NOW()
       WHERE customer_id = $1 AND is_read = false`,
      [req.user.userId]
    );
    res.json({ message: 'All notifications marked as read' });
  } catch (err) {
    next(err);
  }
});

// POST /api/admin/notifications/send (admin only)
router.post('/admin/send', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const { title, body, targetCustomers, type } = req.body;
    if (!title || !body) {
      return res.status(400).json({ message: 'title and body are required' });
    }

    let customerIds = [];
    if (targetCustomers === 'all' || !targetCustomers) {
      const result = await pool.query('SELECT id FROM customers WHERE is_active = true');
      customerIds = result.rows.map((r) => r.id);
    } else if (Array.isArray(targetCustomers)) {
      customerIds = targetCustomers;
    }

    if (customerIds.length === 0) {
      return res.json({ message: 'No customers to notify', sent: 0 });
    }

    const values = customerIds
      .map((_, i) => `($${i * 4 + 1}, $${i * 4 + 2}, $${i * 4 + 3}, $${i * 4 + 4})`)
      .join(', ');

    const params = customerIds.flatMap((id) => [id, title, body, type || 'promo']);

    await pool.query(
      `INSERT INTO notifications (customer_id, title, body, type) VALUES ${values}`,
      params
    );

    res.json({ message: 'Notifications sent', sent: customerIds.length });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
