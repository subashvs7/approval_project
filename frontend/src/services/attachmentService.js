import api from './api';

/**
 * Request attachment operations. Uploads use multipart; downloads stream the
 * (auth-protected) file as a blob and trigger a browser save.
 */
const attachmentService = {
  upload: (requestId, files) => {
    const form = new FormData();
    files.forEach((file) => form.append('files[]', file));
    // Content-Type undefined => browser sets multipart boundary itself.
    return api
      .post(`/requests/${requestId}/attachments`, form, { headers: { 'Content-Type': undefined } })
      .then((r) => r.data.data);
  },

  download: async (id, fileName) => {
    const res = await api.get(`/attachments/${id}/download`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName || 'download';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  remove: (id) => api.delete(`/attachments/${id}`).then((r) => r.data),
};

export default attachmentService;
