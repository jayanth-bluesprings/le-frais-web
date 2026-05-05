import { create } from 'zustand';

function loadUser() {
  try { return JSON.parse(localStorage.getItem('bo_user') || 'null'); } catch { return null; }
}

export const useAuthStore = create((set) => ({
  user:  loadUser(),
  token: localStorage.getItem('bo_token') || null,

  login(data) {
    localStorage.setItem('bo_token', data.token);
    localStorage.setItem('bo_user', JSON.stringify({ name: data.name, email: data.email, role: data.role }));
    set({ user: { name: data.name, email: data.email, role: data.role }, token: data.token });
  },

  logout() {
    localStorage.removeItem('bo_token');
    localStorage.removeItem('bo_user');
    set({ user: null, token: null });
  },
}));
