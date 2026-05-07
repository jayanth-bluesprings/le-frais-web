import client from './client';

export const discountsApi = {
  list:     (params) => client.get('/backoffice/discounts', { params }).then(r => r.data.data),
  create:   (body)   => client.post('/backoffice/discounts', body).then(r => r.data.data),
  update:   (id, b)  => client.put(`/backoffice/discounts/${id}`, b).then(r => r.data.data),
  remove:   (id)     => client.delete(`/backoffice/discounts/${id}`).then(r => r.data),
  validate: (body)   => client.post('/backoffice/discounts/validate', body).then(r => r.data.data),
};
