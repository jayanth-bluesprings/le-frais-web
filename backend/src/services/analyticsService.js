const { pool } = require('../db');

async function getDashboardMetrics(startDate, endDate) {
  const start = startDate || new Date(new Date().setHours(0, 0, 0, 0));
  const end = endDate || new Date();

  const [ordersResult, customersResult, revenueResult] = await Promise.all([
    pool.query(
      `SELECT
         COUNT(*) AS "totalOrders",
         COUNT(CASE WHEN status != 'CANCELLED' THEN 1 END) AS "completedOrders",
         COUNT(CASE WHEN status = 'CANCELLED' THEN 1 END) AS "cancelledOrders",
         AVG(CASE WHEN total_amount > 0 AND status != 'CANCELLED' THEN total_amount END) AS "avgOrderValue"
       FROM orders WHERE created_at BETWEEN $1 AND $2`,
      [start, end]
    ),
    pool.query(
      `SELECT
         COUNT(*) AS "newCustomers"
       FROM customers WHERE created_at BETWEEN $1 AND $2`,
      [start, end]
    ),
    pool.query(
      `SELECT COALESCE(SUM(total_amount), 0) AS "totalRevenue"
       FROM orders WHERE created_at BETWEEN $1 AND $2 AND status = 'COMPLETED'`,
      [start, end]
    ),
  ]);

  const o = ordersResult.rows[0];
  const c = customersResult.rows[0];
  const r = revenueResult.rows[0];

  return {
    totalOrders: parseInt(o.totalOrders, 10),
    completedOrders: parseInt(o.completedOrders, 10),
    cancelledOrders: parseInt(o.cancelledOrders, 10),
    averageOrderValue: Math.round(parseFloat(o.avgOrderValue) || 0),
    totalRevenue: parseInt(r.totalRevenue, 10),
    newCustomers: parseInt(c.newCustomers, 10),
  };
}

async function getSalesTrend(period) {
  let groupBy, dateFormat;
  switch (period) {
    case 'week':
      groupBy = "DATE_TRUNC('day', created_at)";
      break;
    case 'month':
      groupBy = "DATE_TRUNC('day', created_at)";
      break;
    case 'year':
      groupBy = "DATE_TRUNC('month', created_at)";
      break;
    default:
      groupBy = "DATE_TRUNC('hour', created_at)";
  }

  const daysMap = { today: 1, week: 7, month: 30, year: 365 };
  const days = daysMap[period] || 1;

  const result = await pool.query(
    `SELECT
       ${groupBy} AS date,
       COUNT(*) AS orders,
       COALESCE(SUM(total_amount), 0) AS sales
     FROM orders
     WHERE created_at >= NOW() - INTERVAL '${days} days'
       AND status != 'CANCELLED'
     GROUP BY ${groupBy}
     ORDER BY date ASC`
  );

  return result.rows.map((r) => ({
    date: r.date,
    orders: parseInt(r.orders, 10),
    sales: parseInt(r.sales, 10),
  }));
}

async function getTopSellingItems(limit = 10, startDate, endDate) {
  const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const end = endDate || new Date();

  const result = await pool.query(
    `SELECT
       oi.item_id AS "itemId",
       oi.name,
       SUM(oi.quantity) AS quantity,
       SUM(oi.price * oi.quantity) AS revenue
     FROM order_items oi
     JOIN orders o ON o.id = oi.order_id
     WHERE o.created_at BETWEEN $1 AND $2
       AND o.status != 'CANCELLED'
     GROUP BY oi.item_id, oi.name
     ORDER BY quantity DESC
     LIMIT $3`,
    [start, end, limit]
  );

  return result.rows.map((r) => ({
    itemId: r.itemId,
    name: r.name,
    quantity: parseInt(r.quantity, 10),
    revenue: parseInt(r.revenue, 10),
  }));
}

async function getPeakHours() {
  const result = await pool.query(
    `SELECT
       EXTRACT(HOUR FROM created_at) AS hour,
       COUNT(*) AS "orderCount"
     FROM orders
     WHERE created_at >= NOW() - INTERVAL '30 days'
     GROUP BY hour
     ORDER BY hour ASC`
  );

  return result.rows.map((r) => ({
    hour: parseInt(r.hour, 10),
    orderCount: parseInt(r.orderCount, 10),
  }));
}

async function getCustomerMetrics(startDate, endDate) {
  const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const end = endDate || new Date();

  const result = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM customers) AS "totalCustomers",
       (SELECT COUNT(*) FROM customers WHERE created_at BETWEEN $1 AND $2) AS "newCustomers",
       (SELECT COUNT(DISTINCT customer_id) FROM orders
        WHERE customer_id IS NOT NULL
        GROUP BY customer_id HAVING COUNT(*) > 1) AS "repeatCustomers"`,
    [start, end]
  );

  const r = result.rows[0];
  return {
    totalCustomers: parseInt(r.totalCustomers, 10),
    newCustomers: parseInt(r.newCustomers, 10),
    repeatCustomers: parseInt(r.repeatCustomers || 0, 10),
  };
}

module.exports = {
  getDashboardMetrics,
  getSalesTrend,
  getTopSellingItems,
  getPeakHours,
  getCustomerMetrics,
};
