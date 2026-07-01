import { createCrudService } from './crudService';
import api from './api';

/**
 * Concrete services for the organisation master resources. Each reuses the
 * shared CRUD service factory.
 */
export const companyService = createCrudService('companies');
export const branchService = {
  ...createCrudService('branches'),
  /** Returns the next auto-generated code for a branch, optionally scoped to a company. */
  nextCode: (companyId = null) => {
    const params = companyId ? { company_id: companyId } : {};
    return api.get('/branches/next-code', { params }).then((r) => r.data.data.code);
  },
};
export const departmentService = {
  ...createCrudService('departments'),
  /** Returns the next auto-generated code for a department, optionally scoped to a company. */
  nextCode: (companyId = null) => {
    const params = companyId ? { company_id: companyId } : {};
    return api.get('/departments/next-code', { params }).then((r) => r.data.data.code);
  },
};
export const designationService = {
  ...createCrudService('designations'),
  nextCode: (companyId = null) => {
    const params = companyId ? { company_id: companyId } : {};
    return api.get('/designations/next-code', { params }).then((r) => r.data.data.code);
  },
};
export const employeeService = createCrudService('employees');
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
