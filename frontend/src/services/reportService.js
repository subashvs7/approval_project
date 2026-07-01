import api from './api';

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

const reportService = {
  summary: (params = {}) => api.get('/reports/summary', { params }).then((r) => r.data.data),
  detailed: (params = {}) => api.get('/reports/detailed', { params }).then((r) => r.data.data),

  export: async (params, format) => {
    const res = await api.get('/reports/export', {
      params: { ...params, format },
      responseType: 'blob',
    });
    const cd = res.headers['content-disposition'] || '';
    const match = cd.match(/filename=?"?([^";]+)"?/);
    const name = match ? match[1] : `report.${format === 'pdf' ? 'pdf' : 'csv'}`;
    saveBlob(res.data, name);
  },
};

export default reportService;
