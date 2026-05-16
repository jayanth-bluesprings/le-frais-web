const { randomUUID } = require('crypto');
const { pool } = require('../db');
const { broadcastKds } = require('../websockets/orderBroadcaster');

// ── Order Activities ───────────────────────────────────────────────────────

async function createOrder(payload) {
  const {
    orderId,
    orderType,
    tableId,
    tableNumber,
    customerName,
    phone,
    deliveryAddress,
    items,
    customerId = null,
    specialInstructions = null,
    paymentMethod = 'CARD',
    discount = 0,
    deliveryCharge = 0,
    source = 'direct',
  } = payload;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const gst = Math.round(subtotal * 0.05);
  const serviceCharge = ['Dine In', 'dineIn'].includes(orderType)
    ? Math.round(subtotal * 0.1)
    : 0;
  const totalAmount = subtotal + gst + serviceCharge + deliveryCharge - discount;
  const estimatedTime = orderType === 'Delivery' ? 45 : 20;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let resolvedTableNumber = tableNumber;
    let resolvedTableName = null;

    if (tableId) {
      const tableResult = await client.query(
        `SELECT id, table_name, is_active
         FROM restaurant_tables
         WHERE id = $1`,
        [tableId]
      );
      const table = tableResult.rows[0];

      if (!table || !table.is_active) {
        throw new Error('Invalid or inactive dine-in table');
      }

      resolvedTableNumber = Number(table.id);
      resolvedTableName = table.table_name;
    }

    const insertResult = await client.query(
      `INSERT INTO orders
         (id, customer_id, order_type, table_id, table_number, customer_name, phone,
          delivery_address, status, payment_status, payment_method,
          subtotal, gst, service_charge, delivery_charge, discount,
          total_amount, special_instructions, estimated_time, source)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
       ON CONFLICT (id) DO UPDATE SET
         total_amount = EXCLUDED.total_amount,
         updated_at   = NOW()
       RETURNING order_number AS "orderNumber"`,
      [
        orderId, customerId, orderType, tableId || null, resolvedTableNumber, customerName, phone,
        deliveryAddress, 'PLACED', 'PENDING', paymentMethod,
        subtotal, gst, serviceCharge, deliveryCharge, discount,
        totalAmount, specialInstructions, estimatedTime, source,
      ]
    );
    const orderNumber = insertResult.rows[0]?.orderNumber ?? null;

    // Delete existing items (idempotent re-run support)
    await client.query('DELETE FROM order_items WHERE order_id = $1', [orderId]);

    // Batch insert all items in one round-trip
    if (items.length > 0) {
      const valuePlaceholders = items.map((_, i) => {
        const base = i * 6;
        return `($${base + 1},$${base + 2},$${base + 3},$${base + 4},$${base + 5},$${base + 6})`;
      }).join(', ');

      const values = items.flatMap((item) => [
        orderId, item.itemId, item.name, item.price, item.quantity, item.isVeg ?? null,
      ]);

      await client.query(
        `INSERT INTO order_items (order_id, item_id, name, price, quantity, is_veg)
         VALUES ${valuePlaceholders}`,
        values
      );
    }

    await client.query('COMMIT');

    broadcastKds({
      type: 'ORDER_PLACED',
      orderId,
      orderType,
      tableId: tableId || null,
      tableNumber: resolvedTableNumber,
      tableName: resolvedTableName,
      status: 'PLACED',
      total: totalAmount,
      items: items.map((item) => ({
        itemId: item.itemId,
        name: item.name,
        quantity: item.quantity,
        isVeg: item.isVeg ?? null,
      })),
      createdAt: new Date().toISOString(),
    });

    // ── Auto-update daily sold counts and hide items that hit their limit ──
    // Matches menu_items by name (case-insensitive) since the POS uses local IDs.
    await pool.query(`
      UPDATE menu_items mi
      SET sold_today      = CASE
                              WHEN sold_today_date < CURRENT_DATE THEN oi.total_qty::int
                              ELSE (sold_today + oi.total_qty)::int
                            END,
          sold_today_date = CURRENT_DATE,
          is_available    = CASE
                              WHEN daily_limit IS NOT NULL AND (
                                CASE WHEN sold_today_date < CURRENT_DATE
                                     THEN oi.total_qty::int
                                     ELSE (sold_today + oi.total_qty)::int
                                END
                              ) >= daily_limit THEN false
                              ELSE is_available
                            END,
          updated_at      = NOW()
      FROM (
        SELECT LOWER(name) AS lname, SUM(quantity)::int AS total_qty
        FROM order_items WHERE order_id = $1
        GROUP BY LOWER(name)
      ) oi
      WHERE LOWER(mi.name) = oi.lname
    `, [orderId]).catch(() => {});

    return { orderId, orderNumber };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateOrderStatus(orderId, status) {
  await pool.query(
    `UPDATE orders
     SET status = $1, updated_at = NOW(),
         completed_at = CASE WHEN $1 IN ('COMPLETED','DELIVERED') THEN NOW() ELSE completed_at END
     WHERE id = $2`,
    [status, orderId]
  );
  return { orderId, status };
}

// ── Payment Activities ─────────────────────────────────────────────────────

async function initiatePayment(orderId, customerId, amountCents, paymentGateway) {
  const paymentId = randomUUID();

  await pool.query(
    `INSERT INTO payments (id, order_id, customer_id, amount_cents, payment_gateway, status)
     VALUES ($1, $2, $3, $4, $5, 'pending')`,
    [paymentId, orderId, customerId, amountCents, paymentGateway || 'mock']
  );

  return { paymentId };
}

async function markOrderPaid(orderId, paymentId, transactionId) {
  await pool.query(
    `UPDATE payments SET status = 'completed', payment_gateway_id = $1, updated_at = NOW()
     WHERE id = $2`,
    [transactionId || `mock_${Date.now()}`, paymentId]
  );

  const result = await pool.query(
    `UPDATE orders
     SET payment_status = 'COMPLETED', status = 'ACCEPTED', updated_at = NOW()
     WHERE id = $1
     RETURNING id, status`,
    [orderId]
  );

  return result.rows[0];
}

async function handlePaymentError(orderId, paymentId, errorMessage) {
  await pool.query(
    `UPDATE payments SET status = 'failed', error_message = $1, updated_at = NOW()
     WHERE id = $2`,
    [errorMessage, paymentId]
  );

  await pool.query(
    `UPDATE orders
     SET payment_status = 'FAILED', status = 'CANCELLED', updated_at = NOW()
     WHERE id = $1`,
    [orderId]
  );

  return { orderId, paymentId, error: errorMessage };
}

// ── Review Activities ──────────────────────────────────────────────────────

async function saveReview(orderId, customerId, menuItemId, rating, title, comment) {
  const reviewId = randomUUID();

  await pool.query(
    `INSERT INTO reviews (id, order_id, customer_id, menu_item_id, rating, title, comment)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT DO NOTHING`,
    [reviewId, orderId, customerId, menuItemId || null, rating, title || null, comment || null]
  );

  return { reviewId };
}

async function updateMenuItemRating(menuItemId) {
  const result = await pool.query(
    `UPDATE menu_items
     SET rating = (SELECT COALESCE(AVG(rating), 0) FROM reviews WHERE menu_item_id = $1),
         rating_count = (SELECT COUNT(*) FROM reviews WHERE menu_item_id = $1),
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, rating, rating_count`,
    [menuItemId]
  );
  return result.rows[0] || {};
}

// ── Refund Activities ──────────────────────────────────────────────────────

async function initiateRefund(paymentId, amountCents, reason) {
  const refundId = randomUUID();

  const payment = await pool.query('SELECT order_id FROM payments WHERE id = $1', [paymentId]);
  const orderId = payment.rows[0]?.order_id;

  await pool.query(
    `INSERT INTO refunds (id, order_id, payment_id, amount_cents, reason, status)
     VALUES ($1, $2, $3, $4, $5, 'pending')`,
    [refundId, orderId, paymentId, amountCents, reason || null]
  );

  return { refundId };
}

async function markRefundCompleted(refundId, orderId) {
  await pool.query(
    `UPDATE refunds SET status = 'completed', processed_at = NOW() WHERE id = $1`,
    [refundId]
  );

  await pool.query(
    `UPDATE orders SET payment_status = 'REFUNDED', updated_at = NOW() WHERE id = $1`,
    [orderId]
  );

  return { refundId };
}

module.exports = {
  createOrder,
  updateOrderStatus,
  initiatePayment,
  markOrderPaid,
  handlePaymentError,
  saveReview,
  updateMenuItemRating,
  initiateRefund,
  markRefundCompleted,
};
