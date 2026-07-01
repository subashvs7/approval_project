import api from './api';

const notificationService = {
  list: (params = {}) => api.get('/notifications', { params }).then((r) => r.data),
  recent: () => api.get('/notifications/recent').then((r) => r.data.data),
  unreadCount: () => api.get('/notifications/unread-count').then((r) => r.data.data.count),
  markRead: (id) => api.post(`/notifications/${id}/read`).then((r) => r.data.data),
  markAllRead: () => api.post('/notifications/mark-all-read').then((r) => r.data),
  remove: (id) => api.delete(`/notifications/${id}`).then((r) => r.data),
};

export default notificationService;
