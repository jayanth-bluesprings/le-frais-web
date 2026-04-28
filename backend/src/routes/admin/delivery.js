const { Router } = require('express');
const { pool } = require('../../db');
const { verifyAdmin, verifyAdminRole } = require('../../middleware/auth');

const router = Router();
router.use(verifyAdmin);

// ── Drivers ────────────────────────────────────────────────────────────────

router.get('/drivers', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT id, name, phone, vehicle_type AS "vehicleType", vehicle_number AS "vehicleNumber",
              is_active AS "isActive", latitude, longitude,
              current_orders AS "currentOrders", completed_orders AS "completedOrders",
              rating, last_location_update AS "lastLocationUpdate"
       FROM delivery_drivers ORDER BY name ASC`
    );
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

router.post('/drivers', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const { name, phone, vehicleType, vehicleNumber } = req.body;
    if (!name || !phone) return res.status(400).json({ message: 'name and phone are required' });

    const result = await pool.query(
      `INSERT INTO delivery_drivers (name, phone, vehicle_type, vehicle_number)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, phone, vehicle_type AS "vehicleType", vehicle_number AS "vehicleNumber",
                 is_active AS "isActive"`,
      [name, phone, vehicleType || 'bike', vehicleNumber || null]
    );
    res.status(201).json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.put('/drivers/:id', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const { name, phone, vehicleType, vehicleNumber } = req.body;
    const result = await pool.query(
      `UPDATE delivery_drivers
       SET name           = COALESCE($1, name),
           phone          = COALESCE($2, phone),
           vehicle_type   = COALESCE($3, vehicle_type),
           vehicle_number = COALESCE($4, vehicle_number),
           updated_at     = NOW()
       WHERE id = $5
       RETURNING id, name, phone, vehicle_type AS "vehicleType",
                 vehicle_number AS "vehicleNumber", is_active AS "isActive"`,
      [name, phone, vehicleType, vehicleNumber, req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Driver not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

router.put('/drivers/:id/toggle-active', async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE delivery_drivers SET is_active = NOT is_active, updated_at = NOW()
       WHERE id = $1
       RETURNING id, name, is_active AS "isActive"`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Driver not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

// PUT /api/admin/delivery/drivers/:id/location — update driver location
router.put('/drivers/:id/location', async (req, res, next) => {
  try {
    const { latitude, longitude } = req.body;
    await pool.query(
      `UPDATE delivery_drivers
       SET latitude = $1, longitude = $2, last_location_update = NOW()
       WHERE id = $3`,
      [latitude, longitude, req.params.id]
    );
    res.json({ updated: true });
  } catch (err) { next(err); }
});

// ── Assignments ─────────────────────────────────────────────────────────────

router.get('/assignments', async (req, res, next) => {
  try {
    const { status, driverId } = req.query;
    const conditions = [];
    const params = [];

    if (status) { params.push(status); conditions.push(`da.status = $${params.length}`); }
    if (driverId) { params.push(driverId); conditions.push(`da.driver_id = $${params.length}`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const result = await pool.query(
      `SELECT da.id, da.order_id AS "orderId", da.driver_id AS "driverId",
              da.status, da.assigned_at AS "assignedAt",
              da.picked_up_at AS "pickedUpAt", da.delivered_at AS "deliveredAt",
              da.distance_km AS "distanceKm",
              da.estimated_delivery_time AS "estimatedDeliveryTime",
              d.name AS "driverName", d.phone AS "driverPhone"
       FROM delivery_assignments da
       LEFT JOIN delivery_drivers d ON d.id = da.driver_id
       ${where}
       ORDER BY da.assigned_at DESC
       LIMIT 100`,
      params
    );
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

router.get('/assignments/:id', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT da.*, d.name AS "driverName", d.phone AS "driverPhone",
              d.latitude AS "driverLat", d.longitude AS "driverLon"
       FROM delivery_assignments da
       LEFT JOIN delivery_drivers d ON d.id = da.driver_id
       WHERE da.id = $1`,
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ message: 'Assignment not found' });
    res.json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

// GET /api/admin/delivery/active — active deliveries with driver locations
router.get('/active', async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT da.id, da.order_id AS "orderId", da.status,
              d.id AS "driverId", d.name AS "driverName",
              d.latitude AS "driverLat", d.longitude AS "driverLon",
              d.phone AS "driverPhone"
       FROM delivery_assignments da
       JOIN delivery_drivers d ON d.id = da.driver_id
       WHERE da.status IN ('assigned','picked_up','in_transit')
       ORDER BY da.assigned_at DESC`
    );
    res.json({ data: result.rows });
  } catch (err) { next(err); }
});

// POST /api/admin/delivery/assign — manually assign driver to order
router.post('/assign', verifyAdminRole('owner', 'manager'), async (req, res, next) => {
  try {
    const { orderId, driverId } = req.body;
    if (!orderId || !driverId) {
      return res.status(400).json({ message: 'orderId and driverId are required' });
    }

    // Update driver current_orders count
    await pool.query(
      'UPDATE delivery_drivers SET current_orders = current_orders + 1 WHERE id = $1',
      [driverId]
    );

    const result = await pool.query(
      `INSERT INTO delivery_assignments (order_id, driver_id, status)
       VALUES ($1, $2, 'assigned')
       RETURNING id, order_id AS "orderId", driver_id AS "driverId", status`,
      [orderId, driverId]
    );

    await pool.query(
      `UPDATE orders SET driver_id = $1, status = 'OUT_FOR_DELIVERY', updated_at = NOW()
       WHERE id = $2`,
      [driverId, orderId]
    );

    res.status(201).json({ data: result.rows[0] });
  } catch (err) { next(err); }
});

module.exports = router;
