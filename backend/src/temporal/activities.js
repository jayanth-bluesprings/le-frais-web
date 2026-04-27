const { pool } = require('../db');

async function createOrder(payload) {
  const {
    orderId,
    orderType,
    tableNumber,
    customerName,
    phone,
    deliveryAddress,
    items,
  } = payload;

  const totalAmount = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0,
  );

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Upsert the main order
    await client.query(
      `INSERT INTO orders
        (id, order_type, table_number, customer_name, phone, delivery_address, status, total_amount)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       ON CONFLICT (id) DO UPDATE SET
         total_amount = EXCLUDED.total_amount,
         updated_at = NOW()`,
      [
        orderId,
        orderType,
        tableNumber,
        customerName,
        phone,
        deliveryAddress,
        'PLACED',
        totalAmount,
      ],
    );

    // Sync items: clear existing and re-insert
    await client.query('DELETE FROM order_items WHERE order_id = $1', [orderId]);

    for (const item of items) {
      await client.query(
        `INSERT INTO order_items
          (order_id, item_id, name, price, quantity, is_veg)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          orderId,
          item.itemId,
          item.name,
          item.price,
          item.quantity,
          item.isVeg ?? null,
        ],
      );
    }

    await client.query('COMMIT');
    return { orderId };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function updateOrderStatus(orderId, status) {
  await pool.query(
    'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2',
    [status, orderId],
  );
  return { orderId, status };
}

module.exports = {
  createOrder,
  updateOrderStatus,
};
