const { Router } = require('express');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');
const { getTemporalClient } = require('../../temporal/client');
const { broadcast } = require('../../websockets/orderBroadcaster');
const { broadcastKds } = require('../../websockets/orderBroadcaster');

const router = Router();

router.use(verifyAdmin);

const KDS_STATUSES = ['ACCEPTED', 'CONFIRMED', 'PREPARING', 'READY'];

// GET /api/admin/kds/orders — active orders for kitchen display
router.get('/orders', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT o.id, o.order_type AS "orderType", o.table_id AS "tableId",
              o.table_number AS "tableNumber", rt.table_name AS "tableName",
              o.customer_name AS "customerName", o.status,
              o.special_instructions AS "specialInstructions",
              o.created_at AS "createdAt", o.updated_at AS "updatedAt",
              EXTRACT(EPOCH FROM (NOW() - o.created_at)) / 60 AS "ageMinutes",
              COALESCE(json_agg(
                json_build_object(
                  'itemId', oi.item_id, 'name', oi.name,
                  'quantity', oi.quantity, 'isVeg', oi.is_veg
                ) ORDER BY oi.id
              ) FILTER (WHERE oi.id IS NOT NULL), '[]') AS items
       FROM orders o
       LEFT JOIN restaurant_tables rt ON rt.id = o.table_id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.status = ANY($1::text[])
       GROUP BY o.id, rt.table_name
       ORDER BY o.created_at ASC`,
      [KDS_STATUSES]
    );

    const orders = result.rows.map((o) => ({
      ...o,
      isUrgent: parseFloat(o.ageMinutes) > 30,
    }));

    res.json({ data: orders });
  } catch (err) { next(err); }
});

// GET /api/admin/kds/stats
router.get('/stats', async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE status IN ('ACCEPTED','CONFIRMED'))::int AS "pendingOrders",
        COUNT(*) FILTER (WHERE status = 'PREPARING')::int AS "preparingOrders",
        COUNT(*) FILTER (WHERE status = 'READY')::int AS "readyOrders",
        COUNT(*) FILTER (WHERE status = 'COMPLETED' AND completed_at >= CURRENT_DATE)::int AS "completedToday",
        AVG(EXTRACT(EPOCH FROM (COALESCE(completed_at, NOW()) - created_at)) / 60)
          FILTER (WHERE status = 'COMPLETED' AND completed_at >= CURRENT_DATE) AS "avgPreparationTime"
      FROM orders`);

    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/admin/kds/orders/:id/mark-preparing
router.put('/orders/:id/mark-preparing', async (req, res, next) => {
  try {
    await _updateKdsStatus(req.params.id, 'PREPARING', res, next);
  } catch (err) { next(err); }
});

// PUT /api/admin/kds/orders/:id/mark-ready
router.put('/orders/:id/mark-ready', async (req, res, next) => {
  try {
    await _updateKdsStatus(req.params.id, 'READY', res, next);
  } catch (err) { next(err); }
});

// PUT /api/admin/kds/orders/:id/mark-completed
router.put('/orders/:id/mark-completed', async (req, res, next) => {
  try {
    await _updateKdsStatus(req.params.id, 'COMPLETED', res, next);
  } catch (err) { next(err); }
});

async function _updateKdsStatus(orderId, newStatus, res, next) {
  const result = await pool.query(
    `UPDATE orders
     SET status = $1, updated_at = NOW(),
         completed_at = CASE WHEN $1 = 'COMPLETED' THEN NOW() ELSE completed_at END
     WHERE id = $2 AND status = ANY($3::text[])
     RETURNING id, status, customer_id AS "customerId"`,
    [newStatus, orderId, KDS_STATUSES.concat(['ACCEPTED', 'CONFIRMED', 'COMPLETED'])]
  );

  if (result.rows.length === 0) {
    return res.status(404).json({ message: 'Order not found or invalid status transition' });
  }

  const order = result.rows[0];

  // Signal Temporal
  try {
    const client = await getTemporalClient();
    await client.getHandle(orderId).signal('setStatus', newStatus);
  } catch (_) {}

  // Broadcast to customer WebSocket
  broadcast(orderId, { orderId, status: newStatus, timestamp: new Date().toISOString() });

  // Broadcast to KDS WebSocket
  broadcastKds({ type: 'STATUS_UPDATED', orderId, status: newStatus });

  // Create notification for customer
  if (order.customerId) {
    const messages = {
      PREPARING: 'Your food is being prepared!',
      READY: 'Your order is ready for pickup!',
      COMPLETED: 'Order completed. Thank you!',
    };
    pool.query(
      `INSERT INTO notifications (customer_id, title, body, type, related_order_id)
       VALUES ($1, $2, $3, 'order_update', $4)`,
      [order.customerId, `Order ${newStatus.toLowerCase()}`, messages[newStatus] || '', orderId]
    ).catch(() => {});
  }

  res.json({ data: { orderId, status: newStatus } });
}

module.exports = router;
