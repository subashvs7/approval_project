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
import { approvalTypeService } from '../../services/masters';
import lookupService from '../../services/lookupService';
import { approvalTypeSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
];

function TypeForm({ record, onSubmit, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [nextCode, setNextCode] = useState('Auto-generated if left blank');
  const { options: categories } = useOptions(() => lookupService.approvalCategories(), []);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(approvalTypeSchema),
    defaultValues: {
      approval_category_id: record?.approval_category_id ? String(record.approval_category_id) : '',
      name: record?.name || '',
      code: record?.code || '',
      description: record?.description || '',
      requires_amount: record?.requires_amount || false,
      icon: record?.icon || '',
      status: record ? record.status : 1,
    },
  });

  const categoryId = watch('approval_category_id');
  const status = watch('status');

  // Fetch live next code preview on create.
  useEffect(() => {
    if (record) return;
    approvalTypeService.nextCode()
      .then((code) => setNextCode(`Will be: ${code}`))
      .catch(() => setNextCode('Auto-generated if left blank'));
  }, [record]);

  const submit = async (values) => {
    setSaving(true);
    try {
      await onSubmit(values);
    } catch (error) {
      Object.entries(extractValidationErrors(error)).forEach(([f, m]) =>
        setError(f, { type: 'server', message: m })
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
            label="Category"
            options={categories}
            placeholder="Select category (optional)"
            error={errors.approval_category_id}
            value={categoryId}
            {...register('approval_category_id')}
          />
        </div>
        <div className="col-md-6">
          <FormInput label="Name" required error={errors.name} {...register('name')} />
        </div>
        <div className="col-md-4">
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
        <div className="col-md-4">
          <FormInput
            label="Icon"
            hint={
              <span>
                Bootstrap icon, e.g. bi-cart (
                <a href="https://icons.getbootstrap.com/" target="_blank" rel="noreferrer">
                  Browse icons
                </a>
                )
              </span>
            }
            error={errors.icon}
            {...register('icon')}
          />
        </div>
        <div className="col-md-4 d-flex align-items-center">
          <div className="form-check mt-2">
            <input
              className="form-check-input"
              type="checkbox"
              id="requires_amount"
              {...register('requires_amount')}
            />
            <label className="form-check-label" htmlFor="requires_amount">
              Requires amount
            </label>
          </div>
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
            value={String(status ?? '')}
            {...register('status', { valueAsNumber: true })}
          />
        </div>
      </div>
      <FormActions onCancel={onCancel} saving={saving} />
    </form>
  );
}

export default function ApprovalTypes({ isEmbedded = false }) {
  const { options: categoryFilter } = useOptions(() => lookupService.approvalCategories(), []);

  const columns = [
    {
      key: 'name',
      label: 'Name',
      sortable: true,
      render: (r) => (
        <span className="fw-semibold">
          {r.icon && <i className={`bi ${r.icon} me-2 text-primary`} />}
          {r.name}
        </span>
      ),
    },
    { key: 'code', label: 'Code', sortable: true },
    { key: 'category', label: 'Category', render: (r) => r.category?.name || '—' },
    {
      key: 'requires_amount',
      label: 'Amount',
      render: (r) =>
        r.requires_amount ? (
          <span className="badge text-bg-warning">Required</span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    { key: 'workflows_count', label: 'Workflows', render: (r) => r.workflows_count ?? 0 },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <ResourceListPage
      isEmbedded={isEmbedded}
      title="Approval Types"
      subtitle="Define the kinds of approvals employees can request"
      entityName="Approval Type"
      service={approvalTypeService}
      crudOptions={{ initialSort: { by: 'name', dir: 'asc' } }}
      columns={columns}
      searchPlaceholder="Search approval types..."
      permissions={{ create: 'approval-types.create', edit: 'approval-types.edit', delete: 'approval-types.delete' }}
      createLabel="New Approval Type"
      renderForm={(props) => <TypeForm {...props} />}
      renderFilters={({ filters, setFilters }) => (
        <>
          <select
            className="form-select form-select-sm"
            style={{ minWidth: 170 }}
            value={filters.approval_category_id ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, approval_category_id: e.target.value }))}
          >
            <option value="">All Categories</option>
            {categoryFilter.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <StatusFilter value={filters.status ?? ''} onChange={(v) => setFilters((f) => ({ ...f, status: v }))} />
        </>
      )}
    />
  );
}
