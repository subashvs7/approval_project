import api from './api';
import { cachedGet, invalidateCache } from './cache';

/**
 * Factory that produces a standard REST service for a master resource.
 * Every master (companies, branches, ...) reuses this — no duplication.
 *
 *   const companyService = createCrudService('companies');
 *   companyService.list({ page: 1, search: 'acme' });
 *
 * `list` always hits the network (it is paginated/searchable), while
 * `options` (dropdown data) is cached. Any mutation clears the reference-data
 * cache so dependent dropdowns stay fresh.
 */
export function createCrudService(resource) {
  const base = `/${resource}`;

  return {
    // Returns the full envelope so callers get { data, meta }. Never cached.
    list: (params = {}) => api.get(base, { params }).then((r) => r.data),

    // Dropdown options [{ id, label }] — cached in-memory.
    options: (params = {}) => cachedGet(`${base}/options`, params),

    get: (id) => api.get(`${base}/${id}`).then((r) => r.data.data),

    create: (payload) =>
      api.post(base, payload).then((r) => {
        invalidateCache();
        return r.data.data;
      }),

    update: (id, payload) =>
      api.put(`${base}/${id}`, payload).then((r) => {
        invalidateCache();
        return r.data.data;
      }),

    remove: (id) =>
      api.delete(`${base}/${id}`).then((r) => {
        invalidateCache();
        return r.data;
      }),
  };
}
