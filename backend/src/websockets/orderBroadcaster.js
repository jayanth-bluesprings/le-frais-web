/**
 * In-memory WebSocket client registry.
 * orderClients: orderId → Set<ws>
 * kdsClients:   Set<ws>  (all kitchen staff)
 */

const orderClients = new Map();
const kdsClients = new Set();

function addOrderClient(orderId, ws) {
  if (!orderClients.has(orderId)) orderClients.set(orderId, new Set());
  orderClients.get(orderId).add(ws);
}

function removeOrderClient(orderId, ws) {
  const set = orderClients.get(orderId);
  if (set) {
    set.delete(ws);
    if (set.size === 0) orderClients.delete(orderId);
  }
}

function addKdsClient(ws) {
  kdsClients.add(ws);
}

function removeKdsClient(ws) {
  kdsClients.delete(ws);
}

function broadcast(orderId, data) {
  const set = orderClients.get(orderId);
  if (!set) return;
  const message = JSON.stringify(data);
  for (const ws of set) {
    if (ws.readyState === 1 /* OPEN */) ws.send(message);
  }
}

function broadcastKds(data) {
  const message = JSON.stringify(data);
  for (const ws of kdsClients) {
    if (ws.readyState === 1) ws.send(message);
  }
}

module.exports = { addOrderClient, removeOrderClient, addKdsClient, removeKdsClient, broadcast, broadcastKds };
