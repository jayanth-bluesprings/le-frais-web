const { config } = require('../config');

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function etaMinutes(distanceKm, avgSpeedKmh = 30) {
  return Math.ceil((distanceKm / avgSpeedKmh) * 60);
}

function getDeliveryEstimate(customerLat, customerLon) {
  const { lat, lon, deliveryRadiusKm, baseDeliveryChargePaise, perKmChargePaise } =
    config.restaurant;

  const distance = calculateDistance(lat, lon, customerLat, customerLon);
  const isServiceable = distance <= deliveryRadiusKm;

  if (!isServiceable) {
    return {
      isServiceable: false,
      distance: Math.round(distance * 100) / 100,
      deliveryCharge: 0,
      estimatedTime: 0,
      message: `Sorry, we only deliver within ${deliveryRadiusKm}km. Your location is ${distance.toFixed(1)}km away.`,
    };
  }

  const deliveryCharge = baseDeliveryChargePaise + Math.ceil(distance) * perKmChargePaise;
  const estimatedTime = etaMinutes(distance) + 25; // 25 min prep + travel

  return {
    isServiceable: true,
    distance: Math.round(distance * 100) / 100,
    deliveryCharge,
    estimatedTime,
    message: null,
  };
}

module.exports = { calculateDistance, etaMinutes, getDeliveryEstimate };
