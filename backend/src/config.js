const dotenv = require('dotenv');

dotenv.config();

const config = {
  port: Number.parseInt(process.env.PORT || '4000', 10),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number.parseInt(process.env.DB_PORT || '5434', 10),
    user: process.env.DB_USER || 'app',
    password: process.env.DB_PASSWORD || 'app',
    database: process.env.DB_NAME || 'app_db',
  },
  temporal: {
    address:  process.env.TEMPORAL_ADDRESS || 'localhost:7233',
    namespace: process.env.TEMPORAL_NAMESPACE || 'default',
    taskQueue: process.env.TEMPORAL_TASK_QUEUE || 'orders',
    disabled: process.env.DISABLE_TEMPORAL === 'true',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'le-frais-dev-secret-change-in-production',
    accessExpiry: process.env.JWT_ACCESS_EXPIRY || '24h',
    refreshExpiry: process.env.JWT_REFRESH_EXPIRY || '30d',
  },
  payment: {
    gateway:               process.env.PAYMENT_GATEWAY || 'mock',
    stripeSecretKey:       process.env.STRIPE_SECRET_KEY || '',
    stripePublishableKey:  process.env.STRIPE_PUBLISHABLE_KEY || '',
    stripeWebhookSecret:   process.env.STRIPE_WEBHOOK_SECRET || '',
    razorpayKeyId:         process.env.RAZORPAY_KEY_ID || '',
    razorpayKeySecret:     process.env.RAZORPAY_KEY_SECRET || '',
    razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || '',
  },
  restaurant: {
    lat: parseFloat(process.env.RESTAURANT_LAT || '12.9716'),
    lon: parseFloat(process.env.RESTAURANT_LON || '77.5946'),
    deliveryRadiusKm: parseFloat(process.env.DELIVERY_RADIUS_KM || '10'),
    baseDeliveryChargePaise: parseInt(process.env.BASE_DELIVERY_CHARGE || '4900', 10),
    perKmChargePaise: parseInt(process.env.PER_KM_CHARGE || '500', 10),
  },
  delivery: {
    porterApiKey: process.env.PORTER_API_KEY || '',
    porterBaseUrl: process.env.PORTER_BASE_URL || 'https://papi.porter.in/v1',
  },
};

module.exports = { config };
