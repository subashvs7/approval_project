import api from './api';

/**
 * Approver-facing operations (pending queue, history, actions).
 */
const approvalService = {
  pending: (params = {}) => api.get('/approvals/pending', { params }).then((r) => r.data),
  history: (params = {}) => api.get('/approvals/history', { params }).then((r) => r.data),
  get: (id) => api.get(`/approvals/${id}`).then((r) => r.data.data),

  approve: (id, remarks) => api.post(`/approvals/${id}/approve`, { remarks }).then((r) => r.data.data),
  reject: (id, remarks) => api.post(`/approvals/${id}/reject`, { remarks }).then((r) => r.data.data),
  returnRequest: (id, remarks) => api.post(`/approvals/${id}/return`, { remarks }).then((r) => r.data.data),
  forward: (id, payload) => api.post(`/approvals/${id}/forward`, payload).then((r) => r.data.data),
  delegate: (id, payload) => api.post(`/approvals/${id}/delegate`, payload).then((r) => r.data.data),
};

export default approvalService;
