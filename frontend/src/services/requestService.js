import api from './api';

/**
 * Requester-facing request operations (my requests + lifecycle actions).
 */
const requestService = {
  list: (params = {}) => api.get('/requests', { params }).then((r) => r.data),
  get: (id) => api.get(`/requests/${id}`).then((r) => r.data.data),
  create: (payload) => api.post('/requests', payload).then((r) => r.data.data),
  update: (id, payload) => api.put(`/requests/${id}`, payload).then((r) => r.data.data),
  remove: (id) => api.delete(`/requests/${id}`).then((r) => r.data),
  submit: (id) => api.post(`/requests/${id}/submit`).then((r) => r.data.data),
  cancel: (id) => api.post(`/requests/${id}/cancel`).then((r) => r.data.data),
  clone: (id) => api.post(`/requests/${id}/clone`).then((r) => r.data.data),
};

export default requestService;
