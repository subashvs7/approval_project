import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import ResourceListPage from '../../components/crud/ResourceListPage';
import FormActions from '../../components/crud/FormActions';
import FormInput from '../../components/ui/FormInput';
import FormSelect from '../../components/ui/FormSelect';
import StatusBadge from '../../components/ui/StatusBadge';
import StatusFilter from '../../components/crud/StatusFilter';
import { approvalCategoryService } from '../../services/masters';
import { approvalCategorySchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
];

function CategoryForm({ record, onSubmit, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [nextCode, setNextCode] = useState('Auto-generated if left blank');

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(approvalCategorySchema),
    defaultValues: {
      name: record?.name || '',
      code: record?.code || '',
      description: record?.description || '',
      status: record ? record.status : 1,
    },
  });

  const status = watch('status');

  // Fetch live next code preview on create.
  useEffect(() => {
    if (record) return;
    approvalCategoryService.nextCode()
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
        <div className="col-md-8">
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

export default function ApprovalCategories({ isEmbedded = false }) {
  const columns = [
    { key: 'name', label: 'Name', sortable: true, render: (r) => <span className="fw-semibold">{r.name}</span> },
    { key: 'code', label: 'Code', sortable: true },
    { key: 'description', label: 'Description', render: (r) => r.description || '—' },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <ResourceListPage
      isEmbedded={isEmbedded}
      title="Approval Categories"
      subtitle="Group approval types (e.g. Financial, Non-Financial)"
      entityName="Approval Category"
      service={approvalCategoryService}
      crudOptions={{ initialSort: { by: 'name', dir: 'asc' } }}
      columns={columns}
      searchPlaceholder="Search categories..."
      permissions={{ create: 'approval-types.create', edit: 'approval-types.edit', delete: 'approval-types.delete' }}
      createLabel="New Category"
      renderForm={(props) => <CategoryForm {...props} />}
      renderFilters={({ filters, setFilters }) => (
        <StatusFilter value={filters.status ?? ''} onChange={(v) => setFilters((f) => ({ ...f, status: v }))} />
      )}
    />
  );
}
