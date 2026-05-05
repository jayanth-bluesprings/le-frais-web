import client from './client';

export const authApi = {
  login: (email, password) =>
    client.post('/auth/admin/login', { email, password }).then(r => r.data.data),
};
