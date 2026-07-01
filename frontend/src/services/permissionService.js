import api from './api';

const permissionService = {
  list: (params = {}) => api.get('/permissions', { params }).then((r) => r.data),
  grouped: () => api.get('/permissions/grouped').then((r) => r.data.data),
  modules: () => api.get('/permissions/modules').then((r) => r.data.data),
};

export default permissionService;
