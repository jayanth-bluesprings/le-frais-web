import client from './client';

export const categoriesApi = {
  list:   ()         => client.get('/backoffice/categories').then(r => r.data.data),
  create: (body)     => client.post('/backoffice/categories', body).then(r => r.data.data),
  update: (id, body) => client.put(`/backoffice/categories/${id}`, body).then(r => r.data.data),
  remove: (id)       => client.delete(`/backoffice/categories/${id}`).then(r => r.data),
};
