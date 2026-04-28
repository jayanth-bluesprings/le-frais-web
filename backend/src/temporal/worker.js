const { Worker } = require('@temporalio/worker');
const { config } = require('../config');
const activities = require('./activities');

async function run() {
  const worker = await Worker.create({
    workflowsPath: require.resolve('./workflows'),
    activities,
    taskQueue: config.temporal.taskQueue,
  });

  console.log(`✅ Temporal worker listening on task queue: ${config.temporal.taskQueue}`);
  await worker.run();
}

run().catch((err) => {
  console.error('Temporal worker error:', err);
  process.exit(1);
});
