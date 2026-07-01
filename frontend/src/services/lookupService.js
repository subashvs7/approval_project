import { cachedGet } from './cache';

/**
 * Reference-data lookups for form dropdowns. Each returns [{ id, label }].
 *
 * Better fetch strategy: instead of hitting a separate endpoint per dropdown
 * (companies, roles, managers, then branches/departments/designations per
 * selected company — up to 7 serial requests for one form), the whole set is
 * fetched ONCE from the batched /lookups/bootstrap endpoint, cached in-memory
 * (see ./cache) and de-duplicated across concurrent callers. Dependent
 * dropdowns then filter that cached data locally — zero extra network calls.
 */
const bootstrap = () => cachedGet('/lookups/bootstrap');

const sameId = (a, b) => String(a) === String(b);

const lookupService = {
  companies: () => bootstrap().then((d) => d.companies),

  branches: (companyId) =>
    bootstrap().then((d) =>
      companyId ? d.branches.filter((b) => sameId(b.company_id, companyId)) : d.branches
    ),

  departments: (companyId, branchId) =>
    bootstrap().then((d) =>
      d.departments.filter(
        (dep) =>
          (!companyId || sameId(dep.company_id, companyId)) &&
          (!branchId || sameId(dep.branch_id, branchId))
      )
    ),

  designations: (companyId, departmentId) =>
    bootstrap().then((d) =>
      d.designations.filter(
        (des) =>
          (!companyId || sameId(des.company_id, companyId)) &&
          (!departmentId || sameId(des.department_id, departmentId))
      )
    ),

  roles: () => bootstrap().then((d) => d.roles),

  managers: (exclude) =>
    bootstrap().then((d) =>
      exclude ? d.managers.filter((m) => !sameId(m.id, exclude)) : d.managers
    ),

  // Approval reference data is only used by the request/workflow forms; keep
  // these as their own small cached calls rather than bloating bootstrap.
  approvalCategories: () => cachedGet('/lookups/approval-categories'),
  approvalTypes: (categoryId) =>
    cachedGet('/lookups/approval-types', categoryId ? { approval_category_id: categoryId } : {}),
};

export default lookupService;
