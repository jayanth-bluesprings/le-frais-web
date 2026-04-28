const {
  proxyActivities,
  defineSignal,
  setHandler,
  condition,
  sleep,
} = require('@temporalio/workflow');

// ── Activity proxies ──────────────────────────────────────────────────────

const { createOrder, updateOrderStatus } = proxyActivities({
  startToCloseTimeout: '30s',
  retry: { maximumAttempts: 3 },
});

const {
  initiatePayment,
  markOrderPaid,
  handlePaymentError,
} = proxyActivities({
  startToCloseTimeout: '30s',
  retry: { maximumAttempts: 3 },
});

const {
  saveReview,
  updateMenuItemRating,
} = proxyActivities({
  startToCloseTimeout: '30s',
  retry: { maximumAttempts: 3 },
});

const {
  initiateRefund,
  markRefundCompleted,
} = proxyActivities({
  startToCloseTimeout: '60s',
  retry: { maximumAttempts: 3 },
});

// ── Signals ───────────────────────────────────────────────────────────────

const setStatusSignal = defineSignal('setStatus');
const paymentConfirmedSignal = defineSignal('paymentConfirmed');
const paymentFailedSignal = defineSignal('paymentFailed');
const reviewSubmittedSignal = defineSignal('reviewSubmitted');
const refundConfirmedSignal = defineSignal('refundConfirmed');

// ── orderWorkflow ─────────────────────────────────────────────────────────

async function orderWorkflow(payload) {
  const { orderId } = payload;
  const statusQueue = [];

  setHandler(setStatusSignal, (status) => {
    statusQueue.push(status);
  });

  // Step 1: Persist the order in DB
  await createOrder(payload);

  // Step 2: Process status signals until terminal state
  while (true) {
    await condition(() => statusQueue.length > 0);
    const nextStatus = statusQueue.shift();
    await updateOrderStatus(orderId, nextStatus);

    if (['COMPLETED', 'DELIVERED', 'CANCELLED'].includes(nextStatus)) {
      break;
    }
  }

  return { orderId };
}

// ── paymentWorkflow ───────────────────────────────────────────────────────

async function paymentWorkflow(orderId, customerId, amountCents, paymentGateway) {
  let paymentResult = null;
  let confirmed = false;
  let failed = false;
  let failReason = '';

  setHandler(paymentConfirmedSignal, (data) => {
    paymentResult = data;
    confirmed = true;
  });

  setHandler(paymentFailedSignal, (data) => {
    failReason = data.reason || 'Payment failed';
    failed = true;
  });

  // Step 1: Initiate payment record
  const payment = await initiatePayment(orderId, customerId, amountCents, paymentGateway);

  // Step 2: Wait for confirmation (30 minute timeout)
  const gotSignal = await condition(
    () => confirmed || failed,
    '30 minutes'
  );

  if (!gotSignal || failed) {
    await handlePaymentError(orderId, payment.paymentId, failReason || 'Payment timed out');
    return { success: false, reason: failReason || 'timeout' };
  }

  // Step 3: Mark paid
  await markOrderPaid(orderId, payment.paymentId, paymentResult.transactionId);
  return { success: true, paymentId: payment.paymentId };
}

// ── reviewWorkflow ────────────────────────────────────────────────────────

async function reviewWorkflow(orderId, customerId) {
  let reviewData = null;

  setHandler(reviewSubmittedSignal, (data) => {
    reviewData = data;
  });

  // Wait up to 30 days for a review
  const submitted = await condition(() => reviewData !== null, '30 days');

  if (submitted && reviewData) {
    const { reviewId } = await saveReview(
      orderId, customerId,
      reviewData.menuItemId, reviewData.rating,
      reviewData.title, reviewData.comment
    );
    if (reviewData.menuItemId) {
      await updateMenuItemRating(reviewData.menuItemId);
    }
    return { reviewId };
  }

  return { expired: true };
}

// ── refundWorkflow ────────────────────────────────────────────────────────

async function refundWorkflow(orderId, paymentId, amountCents, reason) {
  let refundConfirmed = false;

  setHandler(refundConfirmedSignal, () => { refundConfirmed = true; });

  // Step 1: Initiate refund via payment gateway
  const { refundId } = await initiateRefund(paymentId, amountCents, reason);

  // Step 2: Wait for gateway confirmation (5 days)
  await condition(() => refundConfirmed, '5 days');

  // Step 3: Mark complete
  await markRefundCompleted(refundId, orderId);

  return { refundId, success: true };
}

module.exports = { orderWorkflow, paymentWorkflow, reviewWorkflow, refundWorkflow };
