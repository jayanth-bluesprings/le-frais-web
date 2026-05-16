const { Router } = require('express');
const { pool } = require('../db');
const { verifyToken, optionalAuth } = require('../middleware/auth');
const { getTemporalClient } = require('../temporal/client');

const router = Router();

// POST /api/orders/:orderId/review — submit review (mounted from orders router)
async function submitReview(req, res, next) {
  try {
    const { orderId } = req.params;
    const { menuItemId, rating, title, comment } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: 'rating must be between 1 and 5' });
    }

    // Verify the order belongs to this customer and is delivered
    const orderResult = await pool.query(
      `SELECT id, status FROM orders WHERE id = $1 AND customer_id = $2`,
      [orderId, req.user.userId]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (!['COMPLETED', 'DELIVERED', 'SERVED'].includes(orderResult.rows[0].status)) {
      return res.status(400).json({ message: 'Can only review completed orders' });
    }

    const existing = await pool.query(
      'SELECT id FROM reviews WHERE order_id = $1 AND menu_item_id = $2 AND customer_id = $3',
      [orderId, menuItemId || null, req.user.userId]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ message: 'You have already reviewed this item' });
    }

    const result = await pool.query(
      `INSERT INTO reviews (order_id, menu_item_id, customer_id, rating, title, comment)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, order_id AS "orderId", menu_item_id AS "menuItemId",
                 rating, title, comment, created_at AS "createdAt"`,
      [orderId, menuItemId || null, req.user.userId, rating, title || null, comment || null]
    );

    // Update menu item average rating
    if (menuItemId) {
      await pool.query(
        `UPDATE menu_items
         SET rating = (SELECT AVG(rating) FROM reviews WHERE menu_item_id = $1),
             rating_count = (SELECT COUNT(*) FROM reviews WHERE menu_item_id = $1),
             updated_at = NOW()
         WHERE id = $1`,
        [menuItemId]
      );
    }

    // Signal reviewWorkflow so Temporal records this as the review-collection step done
    try {
      const client = await getTemporalClient();
      await client.getHandle(`review-${orderId}`).signal('reviewSubmitted', {
        menuItemId: menuItemId || null,
        rating,
        title: title || null,
        comment: comment || null,
      });
    } catch (_) {}

    res.status(201).json({ data: result.rows[0], message: 'Review submitted' });
  } catch (err) {
    next(err);
  }
}

// GET /api/reviews/menu/:itemId — public reviews for a menu item
router.get('/menu/:itemId', optionalAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT r.id, r.rating, r.title, r.comment,
              r.helpful_count AS "helpfulCount",
              r.is_verified_purchase AS "isVerifiedPurchase",
              r.created_at AS "createdAt",
              CASE WHEN c.last_name IS NOT NULL AND c.last_name != ''
                   THEN c.first_name || ' ' || LEFT(c.last_name, 1) || '.'
                   ELSE COALESCE(c.first_name, 'Customer')
              END AS "reviewerName"
       FROM reviews r
       LEFT JOIN customers c ON c.id = r.customer_id
       WHERE r.menu_item_id = $1
       ORDER BY r.created_at DESC
       LIMIT 100`,
      [req.params.itemId]
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

// PUT /api/reviews/:id
router.put('/:id', verifyToken, async (req, res, next) => {
  try {
    const { rating, title, comment } = req.body;

    const result = await pool.query(
      `UPDATE reviews
       SET rating = COALESCE($1, rating),
           title  = COALESCE($2, title),
           comment = COALESCE($3, comment),
           updated_at = NOW()
       WHERE id = $4 AND customer_id = $5
       RETURNING id, menu_item_id AS "menuItemId", rating, title, comment, updated_at AS "updatedAt"`,
      [rating || null, title || null, comment || null, req.params.id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Recalculate average rating
    const menuItemId = result.rows[0].menuItemId;
    if (menuItemId) {
      await pool.query(
        `UPDATE menu_items
         SET rating = (SELECT AVG(rating) FROM reviews WHERE menu_item_id = $1),
             updated_at = NOW()
         WHERE id = $1`,
        [menuItemId]
      );
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/reviews/:id
router.delete('/:id', verifyToken, async (req, res, next) => {
  try {
    const review = await pool.query(
      'SELECT id, menu_item_id FROM reviews WHERE id = $1 AND customer_id = $2',
      [req.params.id, req.user.userId]
    );

    if (review.rows.length === 0) {
      return res.status(404).json({ message: 'Review not found' });
    }

    await pool.query('DELETE FROM reviews WHERE id = $1', [req.params.id]);

    if (review.rows[0].menu_item_id) {
      await pool.query(
        `UPDATE menu_items
         SET rating = COALESCE((SELECT AVG(rating) FROM reviews WHERE menu_item_id = $1), 0),
             rating_count = (SELECT COUNT(*) FROM reviews WHERE menu_item_id = $1),
             updated_at = NOW()
         WHERE id = $1`,
        [review.rows[0].menu_item_id]
      );
    }

    res.json({ message: 'Review deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = { router, submitReview };
