const { createHmac } = require('crypto');
const { config } = require('../config');

let _razorpay = null;
let _stripe   = null;

function getRazorpay() {
  if (!_razorpay) {
    const Razorpay = require('razorpay');
    _razorpay = new Razorpay({
      key_id:     config.payment.razorpayKeyId,
      key_secret: config.payment.razorpayKeySecret,
    });
  }
  return _razorpay;
}

function getStripe() {
  if (!_stripe) {
    _stripe = require('stripe')(config.payment.stripeSecretKey);
  }
  return _stripe;
}

/**
 * Create a payment order on the selected gateway.
 * Returns { gateway, gatewayOrderId, gatewayData }.
 * gatewayData is forwarded to the client as-is.
 */
async function createGatewayOrder({ orderId, amountRupees, currency = 'INR', customerName, customerEmail, customerPhone }) {
  const gateway = config.payment.gateway;

  if (gateway === 'razorpay') {
    if (!config.payment.razorpayKeyId || !config.payment.razorpayKeySecret) {
      throw new Error('Razorpay credentials not configured');
    }
    const rz = getRazorpay();
    const order = await rz.orders.create({
      amount:   Math.round(amountRupees * 100), // paise
      currency,
      receipt:  orderId.replace(/-/g, '').slice(0, 40),
      notes:    { orderId },
    });
    return {
      gateway: 'razorpay',
      gatewayOrderId: order.id,
      gatewayData: {
        razorpayOrderId: order.id,
        keyId:    config.payment.razorpayKeyId,
        amount:   order.amount,
        currency: order.currency,
        prefill:  {
          name:    customerName  || '',
          email:   customerEmail || '',
          contact: customerPhone || '',
        },
        theme: { color: '#1E5C3A' },
      },
    };
  }

  if (gateway === 'stripe') {
    if (!config.payment.stripeSecretKey) {
      throw new Error('Stripe credentials not configured');
    }
    const stripe = getStripe();
    const intent = await stripe.paymentIntents.create({
      amount:   Math.round(amountRupees * 100),
      currency: currency.toLowerCase(),
      metadata: { orderId },
      automatic_payment_methods: { enabled: true },
    });
    return {
      gateway: 'stripe',
      gatewayOrderId: intent.id,
      gatewayData: {
        clientSecret:   intent.client_secret,
        publishableKey: config.payment.stripePublishableKey,
        amount:         intent.amount,
        currency:       intent.currency,
      },
    };
  }

  // mock / cash / anything else — no real gateway call
  return {
    gateway:        gateway || 'mock',
    gatewayOrderId: null,
    gatewayData:    {},
  };
}

/**
 * Verify a Razorpay payment by checking the HMAC-SHA256 signature.
 */
function verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) {
  const body     = `${razorpayOrderId}|${razorpayPaymentId}`;
  const expected = createHmac('sha256', config.payment.razorpayKeySecret)
    .update(body)
    .digest('hex');
  return expected === razorpaySignature;
}

/**
 * Retrieve a Stripe PaymentIntent and confirm it succeeded.
 */
async function verifyStripePayment(paymentIntentId) {
  const stripe = getStripe();
  const intent = await stripe.paymentIntents.retrieve(paymentIntentId);
  return intent.status === 'succeeded';
}

/**
 * Verify a Razorpay webhook signature.
 * rawBody must be the raw Buffer from express (use express.raw() middleware).
 */
function verifyRazorpayWebhook(rawBody, signature) {
  if (!config.payment.razorpayWebhookSecret) return false;
  const expected = createHmac('sha256', config.payment.razorpayWebhookSecret)
    .update(rawBody)
    .digest('hex');
  return expected === signature;
}

/**
 * Construct a verified Stripe event from the raw request body.
 * Throws if the signature is invalid.
 */
function constructStripeEvent(rawBody, signature) {
  const stripe = getStripe();
  return stripe.webhooks.constructEvent(rawBody, signature, config.payment.stripeWebhookSecret);
}

module.exports = {
  createGatewayOrder,
  verifyRazorpaySignature,
  verifyStripePayment,
  verifyRazorpayWebhook,
  constructStripeEvent,
};
