import api from './api';

/**
 * Thin wrapper around the auth API endpoints. Every method returns the
 * unwrapped `data` payload from the standard API envelope.
 */
const authService = {
  login: (credentials) =>
    api.post('/auth/login', credentials).then((r) => r.data.data),

  logout: () => api.post('/auth/logout').then((r) => r.data),

  me: () => api.get('/auth/me').then((r) => r.data.data),

  updateProfile: (payload) =>
    api.put('/auth/profile', payload).then((r) => r.data.data),

  changePassword: (payload) =>
    api.post('/auth/change-password', payload).then((r) => r.data),

  forgotPassword: (payload) =>
    api.post('/auth/forgot-password', payload).then((r) => r.data),

  resetPassword: (payload) =>
    api.post('/auth/reset-password', payload).then((r) => r.data),
};

export default authService;
