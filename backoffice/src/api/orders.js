import client from './client';

export const ordersApi = {
  list:         (params) => client.get('/orders', { params }).then(r => r.data),
  updateStatus: (id, status) => client.post(`/orders/${id}/status`, { status }).then(r => r.data),
  cancel:       (id, reason) => client.post(`/orders/${id}/cancel`, { reason }).then(r => r.data),
};
