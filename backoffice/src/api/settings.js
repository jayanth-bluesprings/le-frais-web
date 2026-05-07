import client from './client';

export const settingsApi = {
  get:    ()     => client.get('/backoffice/settings').then(r => r.data.data),
  update: (body) => client.put('/backoffice/settings', body).then(r => r.data.data),
};
