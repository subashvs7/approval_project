import { createCrudService } from './crudService';
import { invalidateCache } from './cache';
import api from './api';

/**
 * Concrete services for the organisation master resources. Each reuses the
 * shared CRUD service factory.
 */
export const companyService = {
  ...createCrudService('companies'),
  /** Returns the meaningful code that would be auto-generated for a company name. */
  nextCode: (name = '') => {
    const params = name ? { name } : {};
    return api.get('/companies/next-code', { params }).then((r) => r.data.data.code);
  },
};
export const branchService = {
  ...createCrudService('branches'),
  /** Returns the meaningful code auto-generated from a branch name (scoped to a company). */
  nextCode: (companyId = null, name = '') => {
    const params = {};
    if (companyId) params.company_id = companyId;
    if (name) params.name = name;
    return api.get('/branches/next-code', { params }).then((r) => r.data.data.code);
  },
};
export const departmentService = {
  ...createCrudService('departments'),
  /** Returns the meaningful code auto-generated from a department name (scoped to a company). */
  nextCode: (companyId = null, name = '') => {
    const params = {};
    if (companyId) params.company_id = companyId;
    if (name) params.name = name;
    return api.get('/departments/next-code', { params }).then((r) => r.data.data.code);
  },
};
export const designationService = {
  ...createCrudService('designations'),
  /** Returns the meaningful code auto-generated from a designation name (scoped to a company). */
  nextCode: (companyId = null, name = '') => {
    const params = {};
    if (companyId) params.company_id = companyId;
    if (name) params.name = name;
    return api.get('/designations/next-code', { params }).then((r) => r.data.data.code);
  },
  /** Bulk-sets `level` on one or more designations, e.g. [{ id, level }]. */
  reorder: (items) =>
    api.put('/designations/reorder', { items }).then((r) => {
      invalidateCache();
      return r.data;
    }),
};
export const employeeService = {
  ...createCrudService('employees'),
  /** Returns the meaningful employee code that would be auto-generated from a name. */
  nextCode: (name = '') => {
    const params = name ? { name } : {};
    return api.get('/employees/next-code', { params }).then((r) => r.data.data.code);
  },
};
export const approvalCategoryService = {
  ...createCrudService('approval-categories'),
  nextCode: () => api.get('/approval-categories/next-code').then((r) => r.data.data.code),
};
export const approvalTypeService = {
  ...createCrudService('approval-types'),
  nextCode: () => api.get('/approval-types/next-code').then((r) => r.data.data.code),
};
export const workflowService = createCrudService('workflows');
export const notificationTemplateService = {
  ...createCrudService('notification-templates'),
  nextCode: () => api.get('/notification-templates/next-code').then((r) => r.data.code),
};
export const roleService = createCrudService('roles');
