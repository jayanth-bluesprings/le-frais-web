import client from './client';

export const integrationsApi = {
  list:     ()               => client.get('/backoffice/integrations').then(r => r.data.data),
  update:   (platform, body) => client.put(`/backoffice/integrations/${platform}`, body).then(r => r.data.data),
  testOrder:(platform)       => client.post(`/backoffice/integrations/${platform}/test`).then(r => r.data.data),
  syncMenu: (platform)       => client.post(`/backoffice/integrations/${platform}/sync-menu`).then(r => r.data.data),
  syncLog:  (platform)       => client.get('/backoffice/integrations/sync-log', { params: platform ? { platform } : {} }).then(r => r.data.data),
};
