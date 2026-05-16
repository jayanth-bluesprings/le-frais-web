const { Router } = require('express');
const { pool } = require('../db');
const { verifyToken } = require('../middleware/auth');

const router = Router();

// ─── Constants ────────────────────────────────────────────────────────────────
// 1 point earned per ₹10 of order total (floor), minimum 1 point.
// 1 point = ₹1 redemption value.
const RUPEES_PER_POINT = 10;

// ─────────────────────────────────────────────────────────────────────────────
// Helper: get loyalty balance for a customer
// ─────────────────────────────────────────────────────────────────────────────
async function getLoyaltyBalance(customerId) {
  const { rows } = await pool.query(
    `SELECT COALESCE(SUM(points), 0)::INTEGER AS balance FROM loyalty_points WHERE customer_id = $1`,
    [customerId]
  );
  return rows[0].balance;
}

// ─────────────────────────────────────────────────────────────────────────────
// Helper: earn points for an order — called after order COMPLETED
// ─────────────────────────────────────────────────────────────────────────────
async function earnLoyaltyPoints(customerId, orderId, orderTotal) {
  // Guard against double-earning for the same order
  const existing = await pool.query(
    `SELECT id FROM loyalty_points
     WHERE order_id = $1 AND type = 'earned' LIMIT 1`,
    [orderId]
  );
  if (existing.rows.length > 0) return 0; // already earned

  const earned = Math.max(1, Math.floor(orderTotal / RUPEES_PER_POINT));
  await pool.query(
    `INSERT INTO loyalty_points (customer_id, order_id, points, type, description)
     VALUES ($1, $2, $3, 'earned', $4)`,
    [
      customerId,
      orderId,
      earned,
      `Earned ${earned} point${earned === 1 ? '' : 's'} for order`,
    ]
  );
  return earned;
}

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/customer/loyalty
// Returns the customer's current balance and up to 20 recent transactions.
// Requires auth.
// ─────────────────────────────────────────────────────────────────────────────
router.get('/', verifyToken, async (req, res, next) => {
  try {
    const customerId = req.user.userId;

    const [balanceResult, txResult] = await Promise.all([
      pool.query(
        `SELECT COALESCE(SUM(points), 0)::INTEGER AS balance
         FROM loyalty_points WHERE customer_id = $1`,
        [customerId]
      ),
      pool.query(
        `SELECT id,
                order_id AS "orderId",
                points,
                type,
                description,
                created_at AS "createdAt"
         FROM loyalty_points
         WHERE customer_id = $1
         ORDER BY created_at DESC
         LIMIT 20`,
        [customerId]
      ),
    ]);

    const balance = balanceResult.rows[0].balance;

    res.json({
      data: {
        points: balance,
        value: balance, // 1 point = ₹1
        recentTransactions: txResult.rows,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/:orderId/redeem-loyalty
// Deducts loyalty points equal to the cheapest item's price (1 point = ₹1).
// Body: { cheapestItemPrice: number }
// Requires auth.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/:orderId/redeem-loyalty', verifyToken, async (req, res, next) => {
  try {
    const customerId = req.user.userId;
    const { orderId } = req.params;
    const cheapestItemPrice = Number(req.body.cheapestItemPrice ?? 0);

    if (!cheapestItemPrice || cheapestItemPrice <= 0) {
      return res
        .status(400)
        .json({ message: 'cheapestItemPrice must be a positive number' });
    }

    // Verify the order belongs to the customer and is in a redeemable state
    const orderResult = await pool.query(
      `SELECT id, customer_id, status, discount, total_amount
       FROM orders WHERE id = $1`,
      [orderId]
    );
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }
    const order = orderResult.rows[0];
    if (order.customer_id !== customerId) {
      return res.status(403).json({ message: 'Order does not belong to you' });
    }

    // Points needed = cheapestItemPrice (1 point = ₹1)
    const pointsNeeded = Math.ceil(cheapestItemPrice);

    const balance = await getLoyaltyBalance(customerId);
    if (balance < pointsNeeded) {
      return res.status(400).json({
        message: `Insufficient loyalty points. You have ${balance} point${balance === 1 ? '' : 's'}, need ${pointsNeeded}.`,
        balance,
        required: pointsNeeded,
      });
    }

    // Deduct points
    await pool.query(
      `INSERT INTO loyalty_points (customer_id, order_id, points, type, description)
       VALUES ($1, $2, $3, 'redeemed', $4)`,
      [
        customerId,
        orderId,
        -pointsNeeded,
        `Redeemed ${pointsNeeded} point${pointsNeeded === 1 ? '' : 's'} — cheapest item free`,
      ]
    );

    // Update order discount and total
    const newDiscount = Number(order.discount) + cheapestItemPrice;
    const newTotal = Math.max(0, Number(order.total_amount) - cheapestItemPrice);
    await pool.query(
      `UPDATE orders
       SET discount = $1, total_amount = $2, updated_at = NOW()
       WHERE id = $3`,
      [newDiscount, newTotal, orderId]
    );

    const newBalance = balance - pointsNeeded;
    res.json({
      success: true,
      pointsRedeemed: pointsNeeded,
      discountApplied: cheapestItemPrice,
      newBalance,
      newTotal,
    });
  } catch (err) {
    next(err);
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/orders/:orderId/earn-loyalty  (internal — called after completion)
// Can also be called externally to manually trigger earning for an order.
// Requires auth.
// ─────────────────────────────────────────────────────────────────────────────
router.post('/:orderId/earn-loyalty', verifyToken, async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const customerId = req.user.userId;

    const orderResult = await pool.query(
      `SELECT id, customer_id, total_amount FROM orders WHERE id = $1`,
      [orderId]
    );
    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }
    const order = orderResult.rows[0];
    if (order.customer_id !== customerId) {
      return res.status(403).json({ message: 'Order does not belong to you' });
    }

    const earned = await earnLoyaltyPoints(
      customerId,
      orderId,
      Number(order.total_amount)
    );
    const newBalance = await getLoyaltyBalance(customerId);

    res.json({ success: true, pointsEarned: earned, newBalance });
  } catch (err) {
    next(err);
  }
});

module.exports = { router, earnLoyaltyPoints, getLoyaltyBalance };
