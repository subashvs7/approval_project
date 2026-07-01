import api from './api';

const settingService = {
  index: () => api.get('/settings').then((r) => r.data.data),
  update: (settings) => api.put('/settings', { settings }).then((r) => r.data),
  public: () => api.get('/settings/public').then((r) => r.data.data),
};

export default settingService;
