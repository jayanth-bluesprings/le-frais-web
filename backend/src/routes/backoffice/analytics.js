const { Router } = require('express');
const { pool } = require('../../db');
const { verifyAdmin } = require('../../middleware/auth');

const router = Router();
router.use(verifyAdmin);

function parseDateRange(query) {
  const start = query.startDate
    ? new Date(query.startDate)
    : new Date(new Date().setHours(0, 0, 0, 0));
  const end = query.endDate
    ? new Date(new Date(query.endDate).setHours(23, 59, 59, 999))
    : new Date(new Date().setHours(23, 59, 59, 999));
  return { start, end };
}

// GET /api/backoffice/analytics/revenue-summary
router.get('/revenue-summary', async (req, res, next) => {
  try {
    const { start, end } = parseDateRange(req.query);

    const [totals, payments, orderTypes] = await Promise.all([
      pool.query(
        `SELECT
           COALESCE(SUM(total_amount), 0)::bigint                                                   AS "totalRevenue",
           COALESCE(SUM(CASE WHEN order_type NOT IN ('online','delivery') THEN total_amount END), 0)::bigint AS "offlineSales",
           COALESCE(SUM(CASE WHEN order_type IN ('online','delivery')     THEN total_amount END), 0)::bigint AS "onlineSales",
           COUNT(*)::int                                                                             AS "totalOrders",
           AVG(NULLIF(total_amount, 0))                                                              AS "avgOrderValue",
           COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END)::int                                    AS "cancelledOrders"
         FROM orders
         WHERE created_at BETWEEN $1 AND $2
           AND status != 'CANCELLED'`,
        [start, end]
      ),
      pool.query(
        `SELECT
           COALESCE(payment_method, 'Unknown')  AS method,
           COUNT(*)::int                         AS "count",
           COALESCE(SUM(amount_cents), 0)::bigint AS "amountCents"
         FROM payments
         WHERE created_at BETWEEN $1 AND $2
           AND LOWER(status) IN ('completed', 'paid', 'success')
         GROUP BY payment_method
         ORDER BY "amountCents" DESC`,
        [start, end]
      ),
      pool.query(
        `SELECT
           COALESCE(order_type, 'dine_in') AS "orderType",
           COUNT(*)::int                    AS "count",
           COALESCE(SUM(total_amount), 0)::bigint AS revenue
         FROM orders
         WHERE created_at BETWEEN $1 AND $2
           AND status != 'CANCELLED'
         GROUP BY order_type`,
        [start, end]
      ),
    ]);

    const t = totals.rows[0];
    const totalPayments = payments.rows.reduce((s, r) => s + Number(r.amountCents), 0);

    res.json({
      data: {
        totalRevenue:     Number(t.totalRevenue),
        netSales:         Number(t.totalRevenue),
        offlineSales:     Number(t.offlineSales),
        onlineSales:      Number(t.onlineSales),
        totalOrders:      t.totalOrders,
        cancelledOrders:  t.cancelledOrders,
        avgOrderValue:    Math.round(parseFloat(t.avgOrderValue) || 0),
        paymentMethods:   payments.rows.map(r => ({
          method:     r.method,
          count:      r.count,
          amountCents: Number(r.amountCents),
          percentage: totalPayments > 0
            ? Math.round(Number(r.amountCents) / totalPayments * 100)
            : 0,
        })),
        orderTypes: orderTypes.rows.map(r => ({
          type:    r.orderType,
          count:   r.count,
          revenue: Number(r.revenue),
        })),
      },
    });
  } catch (err) { next(err); }
});

// GET /api/backoffice/analytics/hourly
router.get('/hourly', async (req, res, next) => {
  try {
    const { start, end } = parseDateRange(req.query);

    const { rows } = await pool.query(
      `SELECT
         EXTRACT(HOUR FROM created_at)::int AS hour,
         COUNT(*)::int                       AS orders,
         COALESCE(SUM(total_amount), 0)::bigint AS revenue
       FROM orders
       WHERE created_at BETWEEN $1 AND $2
         AND status != 'CANCELLED'
       GROUP BY hour
       ORDER BY hour ASC`,
      [start, end]
    );

    const hourMap = new Map(rows.map(r => [r.hour, r]));
    const data = Array.from({ length: 24 }, (_, h) => {
      const row = hourMap.get(h);
      return {
        hour:    h,
        label:   `${String(h).padStart(2, '0')}-${String((h + 1) % 24).padStart(2, '0')}`,
        orders:  row ? row.orders : 0,
        revenue: row ? Number(row.revenue) : 0,
      };
    });

    res.json({ data });
  } catch (err) { next(err); }
});

// GET /api/backoffice/analytics/meal-time
router.get('/meal-time', async (req, res, next) => {
  try {
    const { start, end } = parseDateRange(req.query);

    const { rows } = await pool.query(
      `SELECT
         CASE
           WHEN EXTRACT(HOUR FROM created_at) < 6  THEN 'midnight'
           WHEN EXTRACT(HOUR FROM created_at) < 11 THEN 'breakfast'
           WHEN EXTRACT(HOUR FROM created_at) < 16 THEN 'lunch'
           WHEN EXTRACT(HOUR FROM created_at) < 19 THEN 'snacks'
           ELSE                                          'dinner'
         END AS period,
         COUNT(*)::int                       AS orders,
         COALESCE(SUM(total_amount), 0)::bigint AS revenue
       FROM orders
       WHERE created_at BETWEEN $1 AND $2
         AND status != 'CANCELLED'
       GROUP BY period`,
      [start, end]
    );

    const META = {
      midnight:  { label: 'Midnight Sales (12:00 AM – 05:59 AM)', color: '#6366F1' },
      breakfast: { label: 'Breakfast (06:00 AM – 10:59 AM)',      color: '#F59E0B' },
      lunch:     { label: 'Lunch (11:00 AM – 03:59 PM)',          color: '#10B981' },
      snacks:    { label: 'Snacks (04:00 PM – 06:59 PM)',         color: '#F97316' },
      dinner:    { label: 'Dinner (07:00 PM – 11:59 PM)',         color: '#EF4444' },
    };

    const rowMap = new Map(rows.map(r => [r.period, r]));
    const data = Object.entries(META).map(([key, meta]) => ({
      period:  key,
      label:   meta.label,
      color:   meta.color,
      orders:  rowMap.has(key) ? rowMap.get(key).orders : 0,
      revenue: rowMap.has(key) ? Number(rowMap.get(key).revenue) : 0,
    }));

    res.json({ data });
  } catch (err) { next(err); }
});

// GET /api/backoffice/analytics/top-items?limit=10&type=top|low
router.get('/top-items', async (req, res, next) => {
  try {
    const { start, end } = parseDateRange(req.query);
    const limit = Math.min(50, parseInt(req.query.limit, 10) || 10);

    const { rows } = await pool.query(
      `SELECT
         oi.item_id              AS "itemId",
         oi.name,
         SUM(oi.quantity)::int   AS quantity,
         COALESCE(SUM(oi.price::bigint * oi.quantity), 0)::bigint AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.created_at BETWEEN $1 AND $2
         AND o.status != 'CANCELLED'
       GROUP BY oi.item_id, oi.name`,
      [start, end]
    );

    const sorted = [...rows].sort((a, b) => b.quantity - a.quantity);
    res.json({
      data: {
        topSelling: sorted.slice(0, limit).map(r => ({
          ...r, quantity: r.quantity, revenue: Number(r.revenue),
        })),
        lowSelling: [...sorted].reverse().slice(0, limit).map(r => ({
          ...r, quantity: r.quantity, revenue: Number(r.revenue),
        })),
      },
    });
  } catch (err) { next(err); }
});

// GET /api/backoffice/analytics/category-breakdown
router.get('/category-breakdown', async (req, res, next) => {
  try {
    const { start, end } = parseDateRange(req.query);

    const { rows } = await pool.query(
      `SELECT
         COALESCE(mc.name, 'Uncategorized')             AS category,
         COUNT(DISTINCT o.id)::int                      AS orders,
         COALESCE(SUM(oi.price::bigint * oi.quantity), 0)::bigint AS revenue,
         SUM(oi.quantity)::int                          AS "itemsSold"
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       LEFT JOIN menu_items  mi ON mi.id::text = oi.item_id
       LEFT JOIN menu_categories mc ON mc.id = mi.category_id
       WHERE o.created_at BETWEEN $1 AND $2
         AND o.status != 'CANCELLED'
       GROUP BY mc.name
       ORDER BY revenue DESC`,
      [start, end]
    );

    const totalRevenue = rows.reduce((s, r) => s + Number(r.revenue), 0);
    res.json({
      data: rows.map(r => ({
        category:   r.category,
        orders:     r.orders,
        revenue:    Number(r.revenue),
        itemsSold:  r.itemsSold,
        percentage: totalRevenue > 0
          ? Math.round(Number(r.revenue) / totalRevenue * 100)
          : 0,
      })),
    });
  } catch (err) { next(err); }
});

// GET /api/backoffice/analytics/order-lifecycle
router.get('/order-lifecycle', async (req, res, next) => {
  try {
    const { start, end } = parseDateRange(req.query);

    const { rows: [r] } = await pool.query(
      `SELECT
         COUNT(*)::int                                                            AS "fulfilledOrders",
         COALESCE(SUM(total_amount), 0)::bigint                                  AS revenue,
         COALESCE(AVG(EXTRACT(EPOCH FROM (updated_at - created_at)) / 60), 0)   AS "avgTurnover"
       FROM orders
       WHERE created_at BETWEEN $1 AND $2
         AND status = 'COMPLETED'`,
      [start, end]
    );

    res.json({
      data: {
        fulfilledOrders:  r.fulfilledOrders,
        revenue:          Number(r.revenue),
        avgTableTurnover: Math.round(parseFloat(r.avgTurnover) * 100) / 100,
      },
    });
  } catch (err) { next(err); }
});

// GET /api/backoffice/analytics/discounts-tax
router.get('/discounts-tax', async (req, res, next) => {
  try {
    const { start, end } = parseDateRange(req.query);

    const { rows: [r] } = await pool.query(
      `SELECT
         COALESCE(SUM(discount), 0)::bigint        AS "totalDiscount",
         COALESCE(SUM(gst), 0)::bigint              AS "totalTax",
         COALESCE(SUM(service_charge), 0)::bigint   AS "serviceCharge",
         COALESCE(SUM(CASE WHEN order_type NOT IN ('online','delivery') THEN discount END), 0)::bigint AS "offlineDiscount",
         COALESCE(SUM(CASE WHEN order_type IN  ('online','delivery')    THEN discount END), 0)::bigint AS "onlineDiscount"
       FROM orders
       WHERE created_at BETWEEN $1 AND $2
         AND status != 'CANCELLED'`,
      [start, end]
    );

    res.json({
      data: {
        totalDiscount:    Number(r.totalDiscount),
        offlineDiscount:  Number(r.offlineDiscount),
        onlineDiscount:   Number(r.onlineDiscount),
        totalTax:         Number(r.totalTax),
        serviceCharge:    Number(r.serviceCharge),
      },
    });
  } catch (err) { next(err); }
});

module.exports = router;
