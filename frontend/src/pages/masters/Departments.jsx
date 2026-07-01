import { useState, useEffect } from 'react';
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
import { branchService, companyService, departmentService } from '../../services/masters';
import { departmentSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
];

function DepartmentForm({ record, onSubmit, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [nextCode, setNextCode] = useState('Auto-generated if left blank');
  const { options: companies } = useOptions(() => companyService.options(), []);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(departmentSchema),
    defaultValues: {
      company_id: record?.company_id ? String(record.company_id) : '',
      branch_id: record?.branch_id ? String(record.branch_id) : '',
      name: record?.name || '',
      code: record?.code || '',
      description: record?.description || '',
      status: record ? record.status : 1,
    },
  });

  const companyId = watch('company_id');
  const branchId = watch('branch_id');
  const debouncedName = useDebounce(watch('name'), 400);
  const { options: branches } = useOptions(
    () => (companyId ? branchService.options({ company_id: companyId }) : Promise.resolve([])),
    [companyId]
  );

  // Fetch and display the next auto-generated code as a live placeholder (create mode only).
  useEffect(() => {
    if (record) return;
    departmentService.nextCode(companyId || null, debouncedName)
      .then((code) => setNextCode(`Will be: ${code}`))
      .catch(() => setNextCode('Auto-generated if left blank'));
  }, [record, companyId, debouncedName]);

  const submit = async (values) => {
    setSaving(true);
    try {
      await onSubmit(values);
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
      <div className="row">
        <div className="col-md-6">
          <FormSelect
            label="Company"
            required
            options={companies}
            placeholder="Select company"
            error={errors.company_id}
            value={companyId}
            {...register('company_id')}
          />
        </div>
        <div className="col-md-6">
          <FormSelect
            label="Branch"
            options={branches}
            placeholder={companyId ? 'Select branch (optional)' : 'Select a company first'}
            error={errors.branch_id}
            disabled={!companyId}
            value={branchId}
            {...register('branch_id')}
          />
        </div>
        <div className="col-md-6">
          <FormInput label="Department Name" required error={errors.name} {...register('name')} />
        </div>
        <div className="col-md-6">
          <FormInput
            label="Code"
            placeholder={record ? '' : nextCode}
            error={errors.code}
            {...register('code')}
          />
          {!record && (
            <small className="text-muted" style={{ fontSize: '0.78rem' }}>
              Leave blank to auto-generate
            </small>
          )}
        </div>
        <div className="col-12">
          <FormInput label="Description" error={errors.description} {...register('description')} />
        </div>
        <div className="col-md-4">
          <FormSelect
            label="Status"
            options={STATUS_OPTIONS}
            placeholder="Select status"
            error={errors.status}
            value={String(watch('status') ?? '')}
            {...register('status', { valueAsNumber: true })}
          />
        </div>
      </div>
      <FormActions onCancel={onCancel} saving={saving} />
    </form>
  );
}

export default function Departments({ isEmbedded = false }) {
  const { options: companyFilterOptions } = useOptions(() => companyService.options(), []);

  const columns = [
    { key: 'name', label: 'Name', sortable: true, render: (r) => <span className="fw-semibold">{r.name}</span> },
    { key: 'code', label: 'Code', sortable: true },
    { key: 'company', label: 'Company', render: (r) => r.company?.name || '—' },
    { key: 'branch', label: 'Branch', render: (r) => r.branch?.name || '—' },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <ResourceListPage
      isEmbedded={isEmbedded}
      title="Departments"
      subtitle="Manage company departments"
      entityName="Department"
      service={departmentService}
      crudOptions={{ initialSort: { by: 'name', dir: 'asc' } }}
      columns={columns}
      searchPlaceholder="Search departments..."
      permissions={{ create: 'departments.create', edit: 'departments.edit', delete: 'departments.delete' }}
      createLabel="New Department"
      renderForm={(props) => <DepartmentForm {...props} />}
      renderFilters={({ filters, setFilters }) => (
        <>
          <select
            className="form-select form-select-sm"
            style={{ minWidth: 160 }}
            value={filters.company_id ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, company_id: e.target.value }))}
          >
            <option value="">All Companies</option>
            {companyFilterOptions.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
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
