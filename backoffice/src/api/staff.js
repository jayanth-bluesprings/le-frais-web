import client from './client';

export const staffApi = {
  list:          (params)     => client.get('/backoffice/staff', { params }).then(r => r.data),
  create:        (body)       => client.post('/backoffice/staff', body).then(r => r.data.data),
  update:        (id, body)   => client.put(`/backoffice/staff/${id}`, body).then(r => r.data.data),
  resetPassword: (id, body)   => client.post(`/backoffice/staff/${id}/reset-password`, body).then(r => r.data),
  deactivate:    (id)         => client.delete(`/backoffice/staff/${id}`).then(r => r.data),
};
