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
import { branchService, companyService } from '../../services/masters';
import { branchSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
];

function BranchForm({ record, onSubmit, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [nextCode, setNextCode] = useState('Auto-generated if left blank');
  const { options: companies } = useOptions(() => companyService.options(), []);

  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(branchSchema),
    defaultValues: {
      company_id: record?.company_id ? String(record.company_id) : '',
      name: record?.name || '',
      code: record?.code || '',
      email: record?.email || '',
      phone: record?.phone || '',
      is_head_office: record?.is_head_office || false,
      address: record?.address || '',
      city: record?.city || '',
      state: record?.state || '',
      country: record?.country || '',
      pincode: record?.pincode || '',
      status: record ? record.status : 1,
    },
  });

  // Watch company_id + name to refresh the code preview when they change.
  const watchedCompanyId = watch('company_id');
  const debouncedName = useDebounce(watch('name'), 400);

  useEffect(() => {
    // Only show a live preview on the create form (no existing record).
    if (record) return;
    const companyId = watchedCompanyId || null;
    branchService.nextCode(companyId, debouncedName)
      .then((code) => setNextCode(`Will be: ${code}`))
      .catch(() => setNextCode('Auto-generated if left blank'));
  }, [record, watchedCompanyId, debouncedName]);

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
            value={watchedCompanyId}
            {...register('company_id')}
          />
        </div>
        <div className="col-md-6">
          <FormInput label="Branch Name" required error={errors.name} {...register('name')} />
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
        <div className="col-md-6">
          <FormInput label="Email" type="email" error={errors.email} {...register('email')} />
        </div>
        <div className="col-md-6">
          <FormInput label="Phone" error={errors.phone} {...register('phone')} />
        </div>
        <div className="col-md-6 d-flex align-items-center">
          <div className="form-check mt-2">
            <input
              className="form-check-input"
              type="checkbox"
              id="is_head_office"
              {...register('is_head_office')}
            />
            <label className="form-check-label" htmlFor="is_head_office">
              Head Office
            </label>
          </div>
        </div>
        <div className="col-12">
          <FormInput label="Address" error={errors.address} {...register('address')} />
        </div>
        <div className="col-md-3">
          <FormInput label="City" error={errors.city} {...register('city')} />
        </div>
        <div className="col-md-3">
          <FormInput label="State" error={errors.state} {...register('state')} />
        </div>
        <div className="col-md-3">
          <FormInput label="Country" error={errors.country} {...register('country')} />
        </div>
        <div className="col-md-3">
          <FormInput label="Pincode" error={errors.pincode} {...register('pincode')} />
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

export default function Branches({ isEmbedded = false }) {
  const { options: companyFilterOptions } = useOptions(() => companyService.options(), []);

  const columns = [
    { key: 'name', label: 'Name', sortable: true, render: (r) => <span className="fw-semibold">{r.name}</span> },
    { key: 'code', label: 'Code', sortable: true },
    { key: 'company', label: 'Company', render: (r) => r.company?.name || '—' },
    {
      key: 'is_head_office',
      label: 'Type',
      render: (r) =>
        r.is_head_office ? (
          <span className="badge text-bg-info">Head Office</span>
        ) : (
          <span className="text-muted">Branch</span>
        ),
    },
    { key: 'city', label: 'City', render: (r) => r.city || '—' },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <ResourceListPage
      isEmbedded={isEmbedded}
      title="Branches"
      subtitle="Manage company branches"
      entityName="Branch"
      service={branchService}
      crudOptions={{ initialSort: { by: 'name', dir: 'asc' } }}
      columns={columns}
      searchPlaceholder="Search branches..."
      permissions={{ create: 'branches.create', edit: 'branches.edit', delete: 'branches.delete' }}
      createLabel="New Branch"
      renderForm={(props) => <BranchForm {...props} />}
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
