const {
  proxyActivities,
  defineSignal,
  setHandler,
  condition,
} = require('@temporalio/workflow');

const { createOrder, updateOrderStatus } = proxyActivities({
  startToCloseTimeout: '10s',
  retry: { maximumAttempts: 3 },
});

const setStatusSignal = defineSignal('setStatus');

async function orderWorkflow(payload) {
  const { orderId } = payload;
  const statusQueue = [];

  setHandler(setStatusSignal, (status) => {
    statusQueue.push(status);
  });

  await createOrder(payload);

  while (true) {
    await condition(() => statusQueue.length > 0);
    const nextStatus = statusQueue.shift();
    await updateOrderStatus(orderId, nextStatus);

    if (nextStatus === 'COMPLETED') {
      break;
    }
  }

  return { orderId, status: 'COMPLETED' };
}

module.exports = { orderWorkflow };
