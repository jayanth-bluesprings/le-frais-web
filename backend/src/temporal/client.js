const { Connection, WorkflowClient } = require('@temporalio/client');
const { config } = require('../config');

let cachedClient;

async function getTemporalClient() {
  if (cachedClient) {
    return cachedClient;
  }

  const connection = await Connection.connect({
    address: config.temporal.address,
  });

  cachedClient = new WorkflowClient({
    connection,
    namespace: config.temporal.namespace,
  });

  return cachedClient;
}

module.exports = { getTemporalClient };
