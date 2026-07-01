import api from './api';

/**
 * Factory that produces a standard REST service for a master resource.
 * Every master (companies, branches, ...) reuses this — no duplication.
 *
 *   const companyService = createCrudService('companies');
 *   companyService.list({ page: 1, search: 'acme' });
 */
export function createCrudService(resource) {
  const base = `/${resource}`;

  return {
    // Returns the full envelope so callers get { data, meta }.
    list: (params = {}) => api.get(base, { params }).then((r) => r.data),

    // Dropdown options [{ id, label }].
    options: (params = {}) =>
      api.get(`${base}/options`, { params }).then((r) => r.data.data),

    get: (id) => api.get(`${base}/${id}`).then((r) => r.data.data),

    create: (payload) => api.post(base, payload).then((r) => r.data.data),

    update: (id, payload) => api.put(`${base}/${id}`, payload).then((r) => r.data.data),

    remove: (id) => api.delete(`${base}/${id}`).then((r) => r.data),
  };
}
