import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import ResourceListPage from '../../components/crud/ResourceListPage';
import FormActions from '../../components/crud/FormActions';
import FormInput from '../../components/ui/FormInput';
import FormSelect from '../../components/ui/FormSelect';
import StatusBadge from '../../components/ui/StatusBadge';
import StatusFilter from '../../components/crud/StatusFilter';
import useDebounce from '../../hooks/useDebounce';
import { companyService } from '../../services/masters';
import { companySchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
];

function CompanyForm({ record, onSubmit, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [nextCode, setNextCode] = useState('Auto-generated on save');
  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(companySchema),
    defaultValues: {
      name: record?.name || '',
      email: record?.email || '',
      phone: record?.phone || '',
      website: record?.website || '',
      tax_number: record?.tax_number || '',
      address: record?.address || '',
      city: record?.city || '',
      state: record?.state || '',
      country: record?.country || '',
      pincode: record?.pincode || '',
      status: record ? record.status : 1,
    },
  });

  // Live preview of the meaningful code that will be generated from the name.
  const debouncedName = useDebounce(watch('name'), 400);
  useEffect(() => {
    if (record) return;
    companyService.nextCode(debouncedName)
      .then((code) => setNextCode(`Will be: ${code}`))
      .catch(() => setNextCode('Auto-generated on save'));
  }, [record, debouncedName]);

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
          <FormInput label="Company Name" required error={errors.name} {...register('name')} />
        </div>
        <div className="col-md-6">
          <div className="mb-3">
            <label className="form-label fw-semibold">Code</label>
            <input
              className="form-control"
              value={record ? record.code : nextCode}
              disabled
              readOnly
            />
            <div className="form-text">
              Auto-generated from the company name (e.g. “Human Resources” → “HR”).
            </div>
          </div>
        </div>
        <div className="col-md-6">
          <FormInput label="Email" type="email" error={errors.email} {...register('email')} />
        </div>
        <div className="col-md-6">
          <FormInput label="Phone" error={errors.phone} {...register('phone')} />
        </div>
        <div className="col-md-6">
          <FormInput label="Website" error={errors.website} {...register('website')} />
        </div>
        <div className="col-md-6">
          <FormInput label="Tax Number" error={errors.tax_number} {...register('tax_number')} />
        </div>
        <div className="col-12">
          <FormInput label="Address" error={errors.address} {...register('address')} />
        </div>
        <div className="col-md-4">
          <FormInput label="City" error={errors.city} {...register('city')} />
        </div>
        <div className="col-md-4">
          <FormInput label="State" error={errors.state} {...register('state')} />
        </div>
        <div className="col-md-4">
          <FormInput label="Country" error={errors.country} {...register('country')} />
        </div>
        <div className="col-md-4">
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

export default function Companies({ isEmbedded = false }) {
  const columns = [
    { key: 'name', label: 'Name', sortable: true, render: (r) => <span className="fw-semibold">{r.name}</span> },
    { key: 'code', label: 'Code', sortable: true },
    { key: 'email', label: 'Email', render: (r) => r.email || '—' },
    { key: 'phone', label: 'Phone', render: (r) => r.phone || '—' },
    { key: 'city', label: 'City', render: (r) => r.city || '—' },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <ResourceListPage
      isEmbedded={isEmbedded}
      title="Companies"
      subtitle="Manage organisation companies"
      entityName="Company"
      service={companyService}
      crudOptions={{ initialSort: { by: 'name', dir: 'asc' } }}
      columns={columns}
      searchPlaceholder="Search companies..."
      permissions={{ create: 'companies.create', edit: 'companies.edit', delete: 'companies.delete' }}
      createLabel="New Company"
      renderForm={(props) => <CompanyForm {...props} />}
      renderFilters={({ filters, setFilters }) => (
        <StatusFilter
          value={filters.status ?? ''}
          onChange={(v) => setFilters((f) => ({ ...f, status: v }))}
        />
      )}
    />
  );
}
