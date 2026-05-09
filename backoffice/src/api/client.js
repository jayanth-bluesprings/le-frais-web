import axios from 'axios';

const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE ?? 'https://le-frais-backend.onrender.com/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('bo_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('bo_token');
      localStorage.removeItem('bo_user');
      window.location.replace('/login');
    }
    // Normalize: backend uses { message } but pages check .error — bridge both
    if (err.response?.data && !err.response.data.error && err.response.data.message) {
      err.response.data.error = err.response.data.message;
    }
    return Promise.reject(err);
  }
);

export default client;
