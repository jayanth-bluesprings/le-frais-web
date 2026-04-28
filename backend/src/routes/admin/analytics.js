const { Router } = require('express');
const { verifyAdmin } = require('../../middleware/auth');
const analyticsService = require('../../services/analyticsService');

const router = Router();
router.use(verifyAdmin);

// GET /api/admin/analytics/dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const metrics = await analyticsService.getDashboardMetrics(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );
    res.json({ data: metrics });
  } catch (err) { next(err); }
});

// GET /api/admin/analytics/sales?period=today|week|month|year
router.get('/sales', async (req, res, next) => {
  try {
    const { period = 'week' } = req.query;
    const trend = await analyticsService.getSalesTrend(period);
    res.json({ data: trend });
  } catch (err) { next(err); }
});

// GET /api/admin/analytics/items — top selling
router.get('/items', async (req, res, next) => {
  try {
    const { limit = 10, startDate, endDate } = req.query;
    const items = await analyticsService.getTopSellingItems(
      parseInt(limit, 10),
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );
    res.json({ data: items });
  } catch (err) { next(err); }
});

// GET /api/admin/analytics/customers
router.get('/customers', async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const metrics = await analyticsService.getCustomerMetrics(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined
    );
    res.json({ data: metrics });
  } catch (err) { next(err); }
});

// GET /api/admin/analytics/peak-hours
router.get('/peak-hours', async (req, res, next) => {
  try {
    const hours = await analyticsService.getPeakHours();
    res.json({ data: { peakHours: hours } });
  } catch (err) { next(err); }
});

module.exports = router;
