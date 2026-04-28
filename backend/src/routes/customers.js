const { Router } = require('express');
const { pool } = require('../db');
const { verifyToken } = require('../middleware/auth');

const router = Router();

// ── Profile ────────────────────────────────────────────────────────────────

router.get('/profile', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, email, phone,
              first_name AS "firstName", last_name AS "lastName",
              avatar_url AS "avatarUrl", loyalty_points AS "loyaltyPoints",
              created_at AS "createdAt"
       FROM customers WHERE id = $1 AND is_active = true`,
      [req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/profile', verifyToken, async (req, res, next) => {
  try {
    const { firstName, lastName, phone, avatarUrl } = req.body;

    const result = await pool.query(
      `UPDATE customers
       SET first_name = COALESCE($1, first_name),
           last_name  = COALESCE($2, last_name),
           phone      = COALESCE($3, phone),
           avatar_url = COALESCE($4, avatar_url),
           updated_at = NOW()
       WHERE id = $5 AND is_active = true
       RETURNING id, email, phone,
                 first_name AS "firstName", last_name AS "lastName",
                 avatar_url AS "avatarUrl", loyalty_points AS "loyaltyPoints",
                 created_at AS "createdAt"`,
      [firstName || null, lastName || null, phone || null, avatarUrl || null, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Customer not found' });
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// ── Addresses ──────────────────────────────────────────────────────────────

router.get('/addresses', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, customer_id AS "customerId",
              label, street, address_line_1 AS "addressLine1", address_line_2 AS "addressLine2",
              city, state, postal_code AS "postalCode", zip_code AS "zipCode",
              latitude, longitude, address_type AS "addressType",
              instructions, is_default AS "isDefault",
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM customer_addresses
       WHERE customer_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [req.user.userId]
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

router.get('/addresses/:id', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, customer_id AS "customerId",
              label, street, address_line_1 AS "addressLine1", address_line_2 AS "addressLine2",
              city, state, postal_code AS "postalCode", zip_code AS "zipCode",
              latitude, longitude, address_type AS "addressType",
              instructions, is_default AS "isDefault",
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM customer_addresses
       WHERE id = $1 AND customer_id = $2`,
      [req.params.id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Address not found' });
    }

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.post('/addresses', verifyToken, async (req, res, next) => {
  try {
    const {
      label, street, addressLine1, addressLine2, city, state,
      postalCode, zipCode, latitude, longitude, addressType, instructions, isDefault,
    } = req.body;

    if (!city) {
      return res.status(400).json({ message: 'city is required' });
    }

    // If setting as default, unset previous default
    if (isDefault) {
      await pool.query(
        'UPDATE customer_addresses SET is_default = false WHERE customer_id = $1',
        [req.user.userId]
      );
    }

    const result = await pool.query(
      `INSERT INTO customer_addresses
         (customer_id, label, street, address_line_1, address_line_2, city, state,
          postal_code, zip_code, latitude, longitude, address_type, instructions, is_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       RETURNING id, customer_id AS "customerId",
                 label, street, address_line_1 AS "addressLine1", address_line_2 AS "addressLine2",
                 city, state, postal_code AS "postalCode", zip_code AS "zipCode",
                 latitude, longitude, address_type AS "addressType",
                 instructions, is_default AS "isDefault",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [
        req.user.userId,
        label || 'Other',
        street || null,
        addressLine1 || street || null,
        addressLine2 || null,
        city,
        state || null,
        postalCode || zipCode || null,
        zipCode || postalCode || null,
        latitude || null,
        longitude || null,
        addressType || 'other',
        instructions || null,
        isDefault || false,
      ]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put('/addresses/:id', verifyToken, async (req, res, next) => {
  try {
    const { id } = req.params;
    const {
      label, street, city, state, postalCode, zipCode,
      instructions, addressType, isDefault,
    } = req.body;

    // Verify ownership
    const check = await pool.query(
      'SELECT id FROM customer_addresses WHERE id = $1 AND customer_id = $2',
      [id, req.user.userId]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ message: 'Address not found' });
    }

    if (isDefault) {
      await pool.query(
        'UPDATE customer_addresses SET is_default = false WHERE customer_id = $1',
        [req.user.userId]
      );
    }

    const result = await pool.query(
      `UPDATE customer_addresses
       SET label        = COALESCE($1, label),
           street       = COALESCE($2, street),
           city         = COALESCE($3, city),
           state        = COALESCE($4, state),
           postal_code  = COALESCE($5, postal_code),
           zip_code     = COALESCE($5, zip_code),
           instructions = COALESCE($6, instructions),
           address_type = COALESCE($7, address_type),
           is_default   = COALESCE($8, is_default),
           updated_at   = NOW()
       WHERE id = $9 AND customer_id = $10
       RETURNING id, customer_id AS "customerId",
                 label, street, address_line_1 AS "addressLine1", address_line_2 AS "addressLine2",
                 city, state, postal_code AS "postalCode", zip_code AS "zipCode",
                 latitude, longitude, address_type AS "addressType",
                 instructions, is_default AS "isDefault",
                 created_at AS "createdAt", updated_at AS "updatedAt"`,
      [label, street, city, state, postalCode || zipCode, instructions, addressType, isDefault, id, req.user.userId]
    );

    res.json({ data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete('/addresses/:id', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      'DELETE FROM customer_addresses WHERE id = $1 AND customer_id = $2 RETURNING id',
      [req.params.id, req.user.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Address not found' });
    }

    res.json({ message: 'Address deleted' });
  } catch (err) {
    next(err);
  }
});

// ── Order history (shortcut) ───────────────────────────────────────────────

router.get('/orders', verifyToken, async (req, res, next) => {
  try {
    const { limit = 10, offset = 0 } = req.query;
    const result = await pool.query(
      `SELECT o.id, o.customer_id AS "customerId",
              o.order_type AS "orderType", o.table_number AS "tableNumber",
              o.customer_name AS "customerName", o.phone,
              o.delivery_address AS "deliveryAddress",
              o.status, o.payment_status AS "paymentStatus",
              o.payment_method AS "paymentMethod",
              o.subtotal, o.gst, o.service_charge AS "serviceCharge",
              o.delivery_charge AS "deliveryCharge", o.discount,
              o.total_amount AS total, o.estimated_time AS "estimatedTime",
              o.special_instructions AS "specialInstructions",
              o.created_at AS "createdAt", o.completed_at AS "completedAt",
              COALESCE(
                json_agg(
                  json_build_object(
                    'id', oi.id, 'itemId', oi.item_id, 'name', oi.name,
                    'price', oi.price, 'quantity', oi.quantity, 'isVeg', oi.is_veg
                  ) ORDER BY oi.id
                ) FILTER (WHERE oi.id IS NOT NULL), '[]'
              ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.customer_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.userId, parseInt(limit, 10), parseInt(offset, 10)]
    );

    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

// ── Reviews ────────────────────────────────────────────────────────────────

router.get('/my-reviews', verifyToken, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, order_id AS "orderId", menu_item_id AS "menuItemId",
              rating, title, comment, created_at AS "createdAt"
       FROM reviews WHERE customer_id = $1 ORDER BY created_at DESC`,
      [req.user.userId]
    );
    res.json({ data: result.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
