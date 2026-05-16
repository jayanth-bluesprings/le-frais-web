import client from './client';

export const itemsApi = {
  list:        (params)     => client.get('/backoffice/items', { params }).then(r => r.data),
  get:         (id)         => client.get(`/backoffice/items/${id}`).then(r => r.data.data),
  create:      (body)       => client.post('/backoffice/items', body).then(r => r.data.data),
  update:      (id, body)   => client.put(`/backoffice/items/${id}`, body).then(r => r.data.data),
  remove:      (id)         => client.delete(`/backoffice/items/${id}`).then(r => r.data),
  bulkImport:  (items)      => client.post('/backoffice/items/bulk-import', { items }).then(r => r.data.data),
  reorder:     (items)      => client.put('/backoffice/items/reorder', { items }).then(r => r.data),
};
