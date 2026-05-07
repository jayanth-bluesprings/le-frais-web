import client from './client';

export const customersApi = {
  list: (params) => client.get('/backoffice/customers', { params }).then(r => r.data),
  get:  (id)     => client.get(`/backoffice/customers/${id}`).then(r => r.data.data),
};
