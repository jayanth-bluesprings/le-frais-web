import client from './client';

const BASE = '/backoffice/modifier-groups';

export const modifierGroupsApi = {
  list:          ()               => client.get(BASE).then(r => r.data),
  create:        (body)           => client.post(BASE, body).then(r => r.data.data),
  update:        (id, body)       => client.put(`${BASE}/${id}`, body).then(r => r.data.data),
  remove:        (id)             => client.delete(`${BASE}/${id}`).then(r => r.data),

  addOption:     (groupId, body)  => client.post(`${BASE}/${groupId}/options`, body).then(r => r.data.data),
  updateOption:  (optId, body)    => client.put(`${BASE}/options/${optId}`, body).then(r => r.data.data),
  removeOption:  (optId)          => client.delete(`${BASE}/options/${optId}`).then(r => r.data),
};
