const { config } = require('../config');

/**
 * Book a delivery via Porter (or mock when PORTER_API_KEY is not set).
 *
 * @param {object} opts
 * @param {string} opts.orderId          - Internal order UUID
 * @param {string} opts.orderNumber      - Human-readable order number
 * @param {string} opts.deliveryAddress  - Customer's full delivery address
 * @param {number|null} opts.deliveryLat - Customer latitude
 * @param {number|null} opts.deliveryLon - Customer longitude
 * @returns {Promise<{success:boolean, bookingId:string, provider:string, status:string,
 *                    estimatedPickup:string, fare:{currency:string, amount:number},
 *                    trackingUrl:string|null}>}
 */
async function bookDelivery({ orderId, orderNumber, deliveryAddress, deliveryLat, deliveryLon }) {
  const { porterApiKey, porterBaseUrl } = config.delivery;

  // ── Mock mode ────────────────────────────────────────────────────────────────
  if (!porterApiKey) {
    console.info(`[deliveryBooking] PORTER_API_KEY not set — using mock for order ${orderNumber}`);
    return {
      success: true,
      bookingId: `PORTER-MOCK-${Date.now()}`,
      provider: 'porter',
      status: 'booked',
      estimatedPickup: '15 minutes',
      fare: { currency: 'INR', amount: 50 },
      trackingUrl: null,
    };
  }

  // ── Real Porter API ──────────────────────────────────────────────────────────
  const body = {
    request_id: orderId,
    delivery_instructions: {
      instructions_list: [{ type: 'text', description: 'Food delivery' }],
    },
    pickup_details: {
      address: {
        street_address1: 'Le Frais Restaurant',
        lat: config.restaurant.lat,
        lng: config.restaurant.lon,
      },
    },
    drop_details: {
      address: {
        street_address1: deliveryAddress,
        lat: deliveryLat,
        lng: deliveryLon,
      },
    },
    additional_comments: `Handle with care - food order #${orderNumber}`,
  };

  const response = await fetch(`${porterBaseUrl}/orders`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': porterApiKey,
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Porter API error ${response.status}: ${text}`);
  }

  const data = await response.json();

  return {
    success: true,
    bookingId: data.order_id || `PORTER-${Date.now()}`,
    provider: 'porter',
    status: 'booked',
    estimatedPickup: data.estimated_duration
      ? `${data.estimated_duration} minutes`
      : 'unknown',
    fare: data.fare_details || { currency: 'INR', amount: 0 },
    trackingUrl: data.tracking_url || null,
  };
}

module.exports = { bookDelivery };
