const { Router } = require('express');
const { pool } = require('../../db');
const { verifyAdmin, verifyAdminRole } = require('../../middleware/auth');
const { getTemporalClient } = require('../../temporal/client');
const { refundWorkflow } = require('../../temporal/workflows');
const { config } = require('../../config');

const router = Router();
router.use(verifyAdmin);

// ── Tickets ────────────────────────────────────────────────────────────────

router.get('/tickets', async (req, res, next) => {
  try {
    const { status, priority } = req.query;
    const conditions = [];
    const params = [];

    if (status)   { params.push(status);   conditions.push(`st.status = $${params.length}`); }
    if (priority) { params.push(priority); conditions.push(`st.priority = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT st.id, st.order_id AS "orderId", st.subject, st.status, st.priority,
              st.created_at AS "createdAt", st.resolved_at AS "resolvedAt",
              c.email AS "customerEmail",
              c.first_name || ' ' || COALESCE(c.last_name, '') AS "customerName"
       FROM support_tickets st
       LEFT JOIN customers c ON c.id = st.customer_id
       ${where}
       ORDER BY
         CASE st.priority WHEN 'urgent' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
         st.created_at DESC
       LIMIT 100`,
      params
    );
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

router.get('/tickets/:id', async (req, res, next) => {
  try {
    const [ticketResult, responsesResult] = await Promise.all([
      pool.query(
        `SELECT st.*, c.email AS "customerEmail",
                c.first_name AS "customerFirstName", c.last_name AS "customerLastName"
         FROM support_tickets st
         LEFT JOIN customers c ON c.id = st.customer_id
         WHERE st.id = $1`,
        [req.params.id]
      ),
      pool.query(
        `SELECT id, responder_type AS "responderType", message,
                attachments, created_at AS "createdAt"
         FROM support_responses WHERE ticket_id = $1 ORDER BY created_at ASC`,
        [req.params.id]
      ),
    ]);

    if (ticketResult.rows.length === 0) return res.status(404).json({ message: 'Ticket not found' });
    res.json({ data: { ...ticketResult.rows[0], responses: responsesResult.rows } });
  } catch (err) { next(err); }
});

router.post('/tickets/:id/reply', async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ message: 'message is required' });

    const result = await pool.query(
      `INSERT INTO support_responses (ticket_id, responder_id, responder_type, message)
       VALUES ($1, $2, 'admin', $3)
       RETURNING id, message, responder_type AS "responderType", created_at AS "createdAt"`,
      [req.params.id, req.user.userId, message]
    );

    await pool.query(
      `UPDATE support_tickets SET status = 'in_progress', updated_at = NOW() WHERE id = $1`,
      [req.params.id]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.put('/tickets/:id', async (req, res, next) => {
  try {
    const { status, priority } = req.body;
    const result = await pool.query(
      `UPDATE support_tickets
       SET status      = COALESCE($1, status),
           priority    = COALESCE($2, priority),
           resolved_at = CASE WHEN $1 IN ('resolved','closed') THEN NOW() ELSE resolved_at END,
           updated_at  = NOW()
       WHERE id = $3
       RETURNING id, status, priority, resolved_at AS "resolvedAt"`,
      [status, priority, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Ticket not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

// ── Refunds ────────────────────────────────────────────────────────────────

router.get('/refunds', async (req, res, next) => {
  try {
    const { status } = req.query;
    const params = [];
    const where = status ? (params.push(status), `WHERE r.status = $1`) : '';

    const result = await pool.query(
      `SELECT r.id, r.order_id AS "orderId", r.payment_id AS "paymentId",
              r.amount_cents AS "amountCents", r.reason, r.status,
              r.requested_at AS "requestedAt", r.processed_at AS "processedAt"
       FROM refunds r ${where} ORDER BY r.requested_at DESC LIMIT 100`,
      params
    );
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

// POST /api/admin/support/refunds — create refund and start Temporal refundWorkflow
router.post('/refunds', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const { orderId, amount, reason, paymentId } = req.body;
    if (!orderId || !amount) {
      return res.status(400).json({ message: 'orderId and amount are required' });
    }

    const amountCents = Math.round(parseFloat(amount));

    // Resolve paymentId if not provided
    let resolvedPaymentId = paymentId;
    if (!resolvedPaymentId) {
      const paymentRow = await pool.query(
        `SELECT id FROM payments WHERE order_id = $1 AND status = 'completed' LIMIT 1`,
        [orderId]
      );
      resolvedPaymentId = paymentRow.rows[0]?.id || null;
    }

    const result = await pool.query(
      `INSERT INTO refunds (order_id, payment_id, amount_cents, reason, status)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING id, order_id AS "orderId", amount_cents AS "amountCents", status`,
      [orderId, resolvedPaymentId || null, amountCents, reason || null]
    );

    const refund = result.rows[0];

    // Start refundWorkflow in Temporal
    try {
      const client = await getTemporalClient();
      await client.start(refundWorkflow, {
        taskQueue: config.temporal.taskQueue,
        workflowId: `refund-${refund.id}`,
        args: [orderId, resolvedPaymentId, amountCents, reason || null],
      });
    } catch (_) {}

    // Mark order as refunding
    await pool.query(
      `UPDATE orders SET payment_status = 'REFUNDING', updated_at = NOW() WHERE id = $1`,
      [orderId]
    );

    res.status(201).json({ data: refund });
  } catch (err) { next(err); }
});

// POST /api/admin/support/refunds/:id/confirm — signal refundWorkflow that gateway confirmed
router.post('/refunds/:id/confirm', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const refundResult = await pool.query(
      `SELECT id, order_id FROM refunds WHERE id = $1`,
      [req.params.id]
    );
    if (refundResult.rows.length === 0) {
      return res.status(404).json({ message: 'Refund not found' });
    }

    // Signal the Temporal refundWorkflow
    try {
      const client = await getTemporalClient();
      await client.getHandle(`refund-${req.params.id}`).signal('refundConfirmed');
    } catch (_) {}

    // Also update directly in case workflow already completed
    await pool.query(
      `UPDATE refunds SET status = 'completed', processed_at = NOW() WHERE id = $1`,
      [req.params.id]
    );
    await pool.query(
      `UPDATE orders SET payment_status = 'REFUNDED', updated_at = NOW() WHERE id = $1`,
      [refundResult.rows[0].order_id]
    );

    res.json({ data: { id: req.params.id, status: 'completed' } });
  } catch (err) { next(err); }
});

module.exports = router;
