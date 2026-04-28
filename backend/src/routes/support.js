const { Router } = require('express');
const { pool } = require('../db');
const { verifyToken } = require('../middleware/auth');

const router = Router();

// POST /api/support/tickets
router.post('/tickets', verifyToken, async (req, res, next) => {
  try {
    const { orderId, subject, description, priority } = req.body;
    if (!subject || !description) {
      return res.status(400).json({ message: 'subject and description are required' });
    }

    // Verify order ownership if orderId provided
    if (orderId) {
      const check = await pool.query(
        'SELECT id FROM orders WHERE id = $1 AND customer_id = $2',
        [orderId, req.user.userId]
      );
      if (check.rows.length === 0) {
        return res.status(404).json({ message: 'Order not found' });
      }
    }

    const result = await pool.query(
      `INSERT INTO support_tickets (customer_id, order_id, subject, description, priority)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, subject, description, status, priority,
                 created_at AS "createdAt"`,
      [req.user.userId, orderId || null, subject, description, priority || 'medium']
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// GET /api/support/tickets
router.get('/tickets', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, order_id AS "orderId", subject, status, priority,
              created_at AS "createdAt", resolved_at AS "resolvedAt"
       FROM support_tickets
       WHERE customer_id = $1
       ORDER BY created_at DESC`,
      [req.user.userId]
    );
    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/support/tickets/:id
router.get('/tickets/:id', verifyToken, async (req, res, next) => {
  try {
    const ticketResult = await pool.query(
      `SELECT id, order_id AS "orderId", subject, description, status, priority,
              created_at AS "createdAt", resolved_at AS "resolvedAt"
       FROM support_tickets WHERE id = $1 AND customer_id = $2`,
      [req.params.id, req.user.userId]
    );

    if (ticketResult.rows.length === 0) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    const responsesResult = await pool.query(
      `SELECT id, responder_type AS "responderType", message,
              created_at AS "createdAt"
       FROM support_responses WHERE ticket_id = $1 ORDER BY created_at ASC`,
      [req.params.id]
    );

    res.json({
      data: {
        ...ticketResult.rows[0],
        responses: responsesResult.rows,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/support/tickets/:id/reply
router.post('/tickets/:id/reply', verifyToken, async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message) {
      return res.status(400).json({ message: 'message is required' });
    }

    const ticket = await pool.query(
      'SELECT id FROM support_tickets WHERE id = $1 AND customer_id = $2',
      [req.params.id, req.user.userId]
    );
    if (ticket.rows.length === 0) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    const result = await pool.query(
      `INSERT INTO support_responses (ticket_id, responder_id, responder_type, message)
       VALUES ($1, $2, 'customer', $3)
       RETURNING id, message, responder_type AS "responderType", created_at AS "createdAt"`,
      [req.params.id, req.user.userId, message]
    );

    // Re-open ticket if it was resolved
    await pool.query(
      `UPDATE support_tickets SET status = 'open', updated_at = NOW()
       WHERE id = $1 AND status = 'resolved'`,
      [req.params.id]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// PUT /api/support/tickets/:id/close
router.put('/tickets/:id/close', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE support_tickets
       SET status = 'closed', updated_at = NOW()
       WHERE id = $1 AND customer_id = $2
       RETURNING id, status, updated_at AS "updatedAt"`,
      [req.params.id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Ticket not found' });
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
