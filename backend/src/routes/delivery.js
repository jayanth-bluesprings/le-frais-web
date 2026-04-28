const { Router } = require('express');
const { optionalAuth } = require('../middleware/auth');
const { getDeliveryEstimate } = require('../services/geolocationService');

const router = Router();

// GET /api/delivery/estimate?lat=&lng=
router.get('/estimate', optionalAuth, (req, res) => {
  const lat = parseFloat(req.query.lat);
  const lng = parseFloat(req.query.lng || req.query.lon);

  if (isNaN(lat) || isNaN(lng)) {
    return res.status(400).json({ message: 'lat and lng query parameters are required' });
  }

  const estimate = getDeliveryEstimate(lat, lng);
  res.json({ data: estimate });
});

module.exports = router;
