import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import ResourceListPage from '../../components/crud/ResourceListPage';
import FormActions from '../../components/crud/FormActions';
import FormInput from '../../components/ui/FormInput';
import FormSelect from '../../components/ui/FormSelect';
import StatusBadge from '../../components/ui/StatusBadge';
import StatusFilter from '../../components/crud/StatusFilter';
import useOptions from '../../hooks/useOptions';
import useDebounce from '../../hooks/useDebounce';
import useAuth from '../../hooks/useAuth';
import { employeeService } from '../../services/masters';
import lookupService from '../../services/lookupService';
import { makeEmployeeSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
];
const GENDER_OPTIONS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

function SectionTitle({ children }) {
  return <h6 className="fw-bold text-uppercase text-muted small mt-2 mb-3">{children}</h6>;
}

function EmployeeForm({ record, onSubmit, onCancel }) {
  const isEdit = Boolean(record);
  const [saving, setSaving] = useState(false);
  const [nextCode, setNextCode] = useState('Auto-generated if left blank');
  const schema = useMemo(() => makeEmployeeSchema(isEdit), [isEdit]);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      name: record?.name || '',
      email: record?.email || '',
      employee_code: record?.employee_code || '',
      password: record?.plain_password || '',
      password_confirmation: record?.plain_password || '',
      phone: record?.phone || '',
      gender: record?.gender || '',
      date_of_birth: record?.date_of_birth || '',
      joining_date: record?.joining_date || '',
      address: record?.address || '',
      company_id: record?.company_id ? String(record.company_id) : '',
      branch_id: record?.branch_id ? String(record.branch_id) : '',
      department_id: record?.department_id ? String(record.department_id) : '',
      designation_id: record?.designation_id ? String(record.designation_id) : '',
      role_id: record?.role_id ? String(record.role_id) : '',
      reporting_manager_id: record?.reporting_manager_id ? String(record.reporting_manager_id) : '',
      status: record ? record.status : 1,
    },
  });

  // Live preview of the meaningful employee code generated from the name.
  const debouncedName = useDebounce(watch('name'), 400);
  useEffect(() => {
    if (isEdit) return;
    employeeService.nextCode(debouncedName)
      .then((code) => setNextCode(`Will be: ${code}`))
      .catch(() => setNextCode('Auto-generated if left blank'));
  }, [isEdit, debouncedName]);

  const companyId = watch('company_id');
  const branchId = watch('branch_id');
  const departmentId = watch('department_id');
  const designationId = watch('designation_id');
  const roleId = watch('role_id');
  const managerId = watch('reporting_manager_id');
  const gender = watch('gender');
  const status = watch('status');

  const { options: companies } = useOptions(() => lookupService.companies(), []);
  const { options: roles } = useOptions(() => lookupService.roles(), []);
  const { options: managers } = useOptions(() => lookupService.managers(record?.id), [record?.id]);
  const { options: branches } = useOptions(
    () => (companyId ? lookupService.branches(companyId) : Promise.resolve([])),
    [companyId]
  );
  const { options: departments } = useOptions(
    () => (companyId ? lookupService.departments(companyId) : Promise.resolve([])),
    [companyId]
  );
  const { options: designations } = useOptions(
    () => lookupService.designations(companyId, departmentId),
    [companyId, departmentId]
  );

  const submit = async (values) => {
    // Don't send a blank password (keeps the existing one on edit).
    const payload = { ...values };
    if (!payload.password) {
      delete payload.password;
      delete payload.password_confirmation;
    }
    setSaving(true);
    try {
      await onSubmit(payload);
    } catch (error) {
      const fieldErrors = extractValidationErrors(error);
      Object.entries(fieldErrors).forEach(([field, message]) =>
        setError(field, { type: 'server', message })
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <SectionTitle>Personal Details</SectionTitle>
      <div className="row">
        <div className="col-md-6">
          <FormInput label="Full Name" required error={errors.name} {...register('name')} />
        </div>
        <div className="col-md-6">
          <FormInput label="Email" type="email" required error={errors.email} {...register('email')} />
        </div>
        <div className="col-md-4">
          <FormInput
            label="Employee Code"
            placeholder={isEdit ? '' : nextCode}
            hint={isEdit ? undefined : 'Auto-generated from the name if left blank'}
            error={errors.employee_code}
            {...register('employee_code')}
          />
        </div>
        <div className="col-md-4">
          <FormInput label="Phone" error={errors.phone} {...register('phone')} />
        </div>
        <div className="col-md-4">
          <FormSelect
            label="Gender"
            options={GENDER_OPTIONS}
            error={errors.gender}
            value={gender}
            {...register('gender')}
          />
        </div>
        <div className="col-md-4">
          <FormInput label="Date of Birth" type="date" error={errors.date_of_birth} {...register('date_of_birth')} />
        </div>
        <div className="col-md-4">
          <FormInput label="Joining Date" type="date" error={errors.joining_date} {...register('joining_date')} />
        </div>
        <div className="col-12">
          <FormInput label="Address" error={errors.address} {...register('address')} />
        </div>
      </div>

      <SectionTitle>Organisation</SectionTitle>
      <div className="row">
        <div className="col-md-4">
          <FormSelect
            label="Company"
            options={companies}
            error={errors.company_id}
            value={companyId}
            {...register('company_id')}
          />
        </div>
        <div className="col-md-4">
          <FormSelect
            label="Branch"
            options={branches}
            placeholder={companyId ? 'Select branch' : 'Select a company first'}
            disabled={!companyId}
            error={errors.branch_id}
            value={branchId}
            {...register('branch_id')}
          />
        </div>
        <div className="col-md-4">
          <FormSelect
            label="Department"
            options={departments}
            placeholder={companyId ? 'Select department' : 'Select a company first'}
            disabled={!companyId}
            error={errors.department_id}
            value={departmentId}
            {...register('department_id')}
          />
        </div>
        <div className="col-md-4">
          <FormSelect
            label="Designation"
            options={designations}
            error={errors.designation_id}
            value={designationId}
            {...register('designation_id')}
          />
        </div>
        <div className="col-md-4">
          <FormSelect
            label="Role"
            required
            options={roles}
            error={errors.role_id}
            value={roleId}
            {...register('role_id')}
          />
        </div>
        <div className="col-md-4">
          <FormSelect
            label="Reporting Manager"
            options={managers}
            placeholder="No manager"
            error={errors.reporting_manager_id}
            value={managerId}
            {...register('reporting_manager_id')}
          />
        </div>
      </div>

      <SectionTitle>{isEdit ? 'Security (leave blank to keep current password)' : 'Security'}</SectionTitle>
      <div className="row">
        <div className="col-md-4">
          <FormInput
            label="Password"
            type="password"
            required={!isEdit}
            autoComplete="new-password"
            error={errors.password}
            {...register('password')}
          />
        </div>
        <div className="col-md-4">
          <FormInput
            label="Confirm Password"
            type="password"
            required={!isEdit}
            autoComplete="new-password"
            error={errors.password_confirmation}
            {...register('password_confirmation')}
          />
        </div>
        <div className="col-md-4">
          <FormSelect
            label="Status"
            options={STATUS_OPTIONS}
            placeholder="Select status"
            error={errors.status}
            value={String(status ?? '')}
            {...register('status', { valueAsNumber: true })}
          />
        </div>
      </div>

      <FormActions onCancel={onCancel} saving={saving} submitLabel={isEdit ? 'Update Employee' : 'Create Employee'} />
    </form>
  );
}

/**
 * Password cell — masked by default, revealed by the eye icon. Only rendered
 * for super-admins (the API only returns plain_password to them).
 */
function PasswordCell({ value }) {
  const [visible, setVisible] = useState(false);

  if (!value) {
    return <span className="text-muted">—</span>;
  }

  return (
    <div className="d-flex align-items-center gap-2">
      <code className="text-body" style={{ minWidth: 90 }}>
        {visible ? value : '••••••••'}
      </code>
      <button
        type="button"
        className="btn btn-sm btn-link p-0 text-secondary"
        onClick={() => setVisible((v) => !v)}
        title={visible ? 'Hide password' : 'Show password'}
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        <i className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'}`} />
      </button>
    </div>
  );
}

export default function Employees({ isEmbedded = false }) {
  const { hasRole } = useAuth();
  const isSuperAdmin = hasRole('super-admin');
  const { options: companyFilter } = useOptions(() => lookupService.companies(), []);
  const { options: roleFilter } = useOptions(() => lookupService.roles(), []);

  const columns = [
    { key: 'employee_code', label: 'Code', sortable: true, render: (r) => r.employee_code || '—' },
    {
      key: 'name',
      label: 'Employee',
      sortable: true,
      render: (r) => (
        <div>
          <div className="fw-semibold">{r.name}</div>
          <div className="text-muted small">{r.email}</div>
        </div>
      ),
    },
    { key: 'role', label: 'Role', render: (r) => r.role?.name || '—' },
    { key: 'department', label: 'Department', render: (r) => r.department?.name || '—' },
    { key: 'designation', label: 'Designation', render: (r) => r.designation?.name || '—' },
    { key: 'reporting_manager', label: 'Reports To', render: (r) => r.reporting_manager?.name || '—' },
    // Super-admin only: reveal the employee's password with the eye icon.
    ...(isSuperAdmin
      ? [{ key: 'plain_password', label: 'Password', render: (r) => <PasswordCell value={r.plain_password} /> }]
      : []),
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <ResourceListPage
      isEmbedded={isEmbedded}
      title="Employees"
      subtitle="Manage employees, roles and reporting hierarchy"
      entityName="Employee"
      service={employeeService}
      crudOptions={{ initialSort: { by: 'name', dir: 'asc' } }}
      columns={columns}
      searchPlaceholder="Search by name, email, code..."
      permissions={{ create: 'employees.create', edit: 'employees.edit', delete: 'employees.delete' }}
      createLabel="New Employee"
      modalSize="xl"
      renderForm={(props) => <EmployeeForm {...props} />}
      renderFilters={({ filters, setFilters }) => (
        <>
          <select
            className="form-select form-select-sm"
            style={{ minWidth: 150 }}
            value={filters.company_id ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, company_id: e.target.value }))}
          >
            <option value="">All Companies</option>
            {companyFilter.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <select
            className="form-select form-select-sm"
            style={{ minWidth: 140 }}
            value={filters.role_id ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, role_id: e.target.value }))}
          >
            <option value="">All Roles</option>
            {roleFilter.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <StatusFilter
            value={filters.status ?? ''}
            onChange={(v) => setFilters((f) => ({ ...f, status: v }))}
          />
        </>
      )}
    />
  );
}
