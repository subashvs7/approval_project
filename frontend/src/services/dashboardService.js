import api from './api';

const dashboardService = {
  get: () => api.get('/dashboard').then((r) => r.data.data),
};

export default dashboardService;
