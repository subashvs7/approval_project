import api from './api';

/**
 * Reference-data lookups for form dropdowns. Each returns [{ id, label }].
 * Backed by the auth-only /lookups endpoints, so any authenticated user can
 * build cross-module forms regardless of master-management permissions.
 */
const get = (path, params = {}) =>
  api.get(`/lookups/${path}`, { params }).then((r) => r.data.data);

const lookupService = {
  companies: () => get('companies'),
  branches: (companyId) => get('branches', companyId ? { company_id: companyId } : {}),
  departments: (companyId, branchId) =>
    get('departments', {
      ...(companyId ? { company_id: companyId } : {}),
      ...(branchId ? { branch_id: branchId } : {}),
    }),
  designations: (companyId, departmentId) =>
    get('designations', {
      ...(companyId ? { company_id: companyId } : {}),
      ...(departmentId ? { department_id: departmentId } : {}),
    }),
  roles: () => get('roles'),
  managers: (exclude) => get('managers', exclude ? { exclude } : {}),
  approvalCategories: () => get('approval-categories'),
  approvalTypes: (categoryId) =>
    get('approval-types', categoryId ? { approval_category_id: categoryId } : {}),
};

export default lookupService;
