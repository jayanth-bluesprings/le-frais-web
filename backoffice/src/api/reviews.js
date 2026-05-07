import client from './client';

export const reviewsApi = {
  list:   (params) => client.get('/backoffice/reviews', { params }).then(r => r.data),
  remove: (id)     => client.delete(`/backoffice/reviews/${id}`).then(r => r.data),
};
