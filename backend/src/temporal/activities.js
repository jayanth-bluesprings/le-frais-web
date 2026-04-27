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
    customerId = null,
    specialInstructions = null,
    paymentMethod = 'CARD',
    discount = 0,
  } = payload;

  // Calculate totals from items
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const gst = Math.round(subtotal * 0.05); // 5% GST
  const serviceCharge = Math.round(subtotal * 0.1); // 10% service charge
  const totalAmount = subtotal + gst + serviceCharge - discount;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Upsert the main order with all fields
    await client.query(
      `INSERT INTO orders
        (id, customer_id, order_type, table_number, customer_name, phone, delivery_address, 
         status, payment_status, payment_method, subtotal, gst, service_charge, discount, 
         total_amount, special_instructions, estimated_time)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
       ON CONFLICT (id) DO UPDATE SET
         total_amount = EXCLUDED.total_amount,
         updated_at = NOW()`,
      [
        orderId,
        customerId,
        orderType,
        tableNumber,
        customerName,
        phone,
        deliveryAddress,
        'PLACED',
        'PENDING',
        paymentMethod,
        subtotal,
        gst,
        serviceCharge,
        discount,
        totalAmount,
        specialInstructions,
        15, // estimated time in minutes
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
