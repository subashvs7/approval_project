import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { useNavigate } from 'react-router-dom';
import ResourceListPage from '../../components/crud/ResourceListPage';
import Button from '../../components/ui/Button';
import FormActions from '../../components/crud/FormActions';
import FormInput from '../../components/ui/FormInput';
import FormSelect from '../../components/ui/FormSelect';
import StatusBadge from '../../components/ui/StatusBadge';
import StatusFilter from '../../components/crud/StatusFilter';
import useOptions from '../../hooks/useOptions';
import useDebounce from '../../hooks/useDebounce';
import { companyService, departmentService, designationService } from '../../services/masters';
import { designationSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
];

function DesignationForm({ record, onSubmit, onCancel }) {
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
    resolver: yupResolver(designationSchema),
    defaultValues: {
      company_id: record?.company_id ? String(record.company_id) : '',
      department_id: record?.department_id ? String(record.department_id) : '',
      name: record?.name || '',
      code: record?.code || '',
      level: record?.level || 1,
      approval_limit: record?.approval_limit ?? '',
      description: record?.description || '',
      status: record ? record.status : 1,
    },
  });

  const companyId = watch('company_id');
  const departmentId = watch('department_id');
  const debouncedName = useDebounce(watch('name'), 400);

  const { options: departments } = useOptions(
    () =>
      companyId ? departmentService.options({ company_id: companyId }) : Promise.resolve([]),
    [companyId]
  );

  // Fetch live next code preview (create mode only).
  useEffect(() => {
    if (record) return;
    designationService.nextCode(companyId || null, debouncedName)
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
            options={companies}
            placeholder="Select company (optional)"
            error={errors.company_id}
            value={companyId}
            {...register('company_id')}
          />
        </div>
        <div className="col-md-6">
          <FormSelect
            label="Department"
            options={departments}
            placeholder={companyId ? 'Select department (optional)' : 'Select a company first'}
            error={errors.department_id}
            disabled={!companyId}
            value={departmentId}
            {...register('department_id')}
          />
        </div>
        <div className="col-md-6">
          <FormInput label="Designation Name" required error={errors.name} {...register('name')} />
        </div>
        <div className="col-md-3">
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
        <div className="col-md-3">
          <FormInput
            label="Level"
            type="number"
            hint="1 = most senior"
            error={errors.level}
            {...register('level', { valueAsNumber: true })}
          />
        </div>
        <div className="col-md-3">
          <FormInput
            label="Approval Limit"
            hint="Max amount this designation can approve; blank = unlimited"
            error={errors.approval_limit}
            {...register('approval_limit')}
          />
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

export default function Designations({ isEmbedded = false }) {
  const navigate = useNavigate();
  const columns = [
    { key: 'level', label: 'Level', sortable: true, width: 90, render: (r) => <span className="badge text-bg-light">{r.level}</span> },
    { key: 'name', label: 'Name', sortable: true, render: (r) => <span className="fw-semibold">{r.name}</span> },
    { key: 'code', label: 'Code', sortable: true },
    { key: 'company', label: 'Company', render: (r) => r.company?.name || '—' },
    { key: 'department', label: 'Department', render: (r) => r.department?.name || '—' },
    {
      key: 'approval_limit',
      label: 'Approval Limit',
      render: (r) => (r.approval_limit !== null && r.approval_limit !== undefined ? r.approval_limit : <span className="text-muted">Unlimited</span>),
    },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <ResourceListPage
      isEmbedded={isEmbedded}
      title="Designations"
      subtitle="Manage job designations and seniority levels"
      entityName="Designation"
      service={designationService}
      crudOptions={{ initialSort: { by: 'level', dir: 'asc' } }}
      columns={columns}
      searchPlaceholder="Search designations..."
      permissions={{ create: 'designations.create', edit: 'designations.edit', delete: 'designations.delete' }}
      createLabel="New Designation"
      headerActions={
        !isEmbedded && (
          <Button variant="outline-primary" icon="bi-diagram-3" onClick={() => navigate('/designations/hierarchy')}>
            Hierarchy Chart
          </Button>
        )
      }
      renderForm={(props) => <DesignationForm {...props} />}
      renderFilters={({ filters, setFilters }) => (
        <StatusFilter
          value={filters.status ?? ''}
          onChange={(v) => setFilters((f) => ({ ...f, status: v }))}
        />
      )}
    />
  );
}
