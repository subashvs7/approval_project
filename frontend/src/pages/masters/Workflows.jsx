import { useEffect, useState } from 'react';
import { useForm, useFieldArray } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import ResourceListPage from '../../components/crud/ResourceListPage';
import FormActions from '../../components/crud/FormActions';
import FormInput from '../../components/ui/FormInput';
import FormSelect from '../../components/ui/FormSelect';
import StatusBadge from '../../components/ui/StatusBadge';
import StatusFilter from '../../components/crud/StatusFilter';
import Spinner from '../../components/ui/Spinner';
import useOptions from '../../hooks/useOptions';
import { workflowService } from '../../services/masters';
import lookupService from '../../services/lookupService';
import { workflowSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
];
const APPROVER_TYPES = [
  { value: 'reporting_manager', label: 'Reporting Manager' },
  { value: 'escalate_by_limit', label: 'Escalate by Designation Limit' },
  { value: 'role', label: 'By Role' },
  { value: 'designation', label: 'By Designation' },
  { value: 'user', label: 'Specific User' },
];

const NO_APPROVER_SELECT_TYPES = ['reporting_manager', 'escalate_by_limit'];

/**
 * A single approval step row. Uses explicit `value` props on every FormSelect
 * so that saved values populate correctly on edit (async-options timing fix).
 */
function StepRow({
  index,
  register,
  watch,
  setValue,
  errors,
  roles,
  designations,
  users,
  onRemove,
  onMoveUp,
  onMoveDown,
  isFirst,
  isLast,
}) {
  const approverType = watch(`steps.${index}.approver_type`);
  const approverId = watch(`steps.${index}.approver_id`);
  const stepErrors = errors?.steps?.[index] || {};

  const approverOptions =
    approverType === 'role'
      ? roles
      : approverType === 'designation'
      ? designations
      : approverType === 'user'
      ? users
      : [];

  return (
    <div className="border rounded-3 p-3 mb-2 bg-light-subtle">
      <div className="d-flex align-items-center mb-2">
        <span className="badge text-bg-primary rounded-pill me-2">{index + 1}</span>
        <strong className="small text-muted">Approval Level {index + 1}</strong>
        <div className="ms-auto btn-group btn-group-sm">
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={isFirst}
            onClick={onMoveUp}
            title="Move up"
          >
            <i className="bi bi-arrow-up" />
          </button>
          <button
            type="button"
            className="btn btn-outline-secondary"
            disabled={isLast}
            onClick={onMoveDown}
            title="Move down"
          >
            <i className="bi bi-arrow-down" />
          </button>
          <button
            type="button"
            className="btn btn-outline-danger"
            onClick={onRemove}
            title="Remove step"
          >
            <i className="bi bi-trash" />
          </button>
        </div>
      </div>

      <div className="row">
        <div className="col-md-4">
          <FormInput
            label="Step Name"
            required
            error={stepErrors.name}
            placeholder="e.g. Manager Approval"
            {...register(`steps.${index}.name`)}
          />
        </div>
        <div className="col-md-4">
          {/* value prop is required so the saved approver_type shows on edit */}
          <FormSelect
            label="Approver Type"
            required
            options={APPROVER_TYPES}
            placeholder="Select type"
            error={stepErrors.approver_type}
            value={approverType ?? ''}
            {...register(`steps.${index}.approver_type`, {
              onChange: () => setValue(`steps.${index}.approver_id`, ''),
            })}
          />
        </div>
        <div className="col-md-4">
          {approverType && !NO_APPROVER_SELECT_TYPES.includes(approverType) ? (
            /* value prop is required so the saved approver shows on edit */
            <FormSelect
              label="Approver"
              required
              options={approverOptions}
              placeholder="Select approver"
              error={stepErrors.approver_id}
              value={approverId ?? ''}
              {...register(`steps.${index}.approver_id`)}
            />
          ) : (
            <div className="mb-3">
              <label className="form-label fw-semibold">Approver</label>
              <div className="form-control-plaintext text-muted small">
                {approverType === 'reporting_manager' && "Resolved to the requester's reporting manager"}
                {approverType === 'escalate_by_limit' &&
                  "Climbs the reporting chain until an approver's designation limit covers the request amount"}
                {!approverType && 'Select an approver type first'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * List rows only carry `steps_count` (not the actual steps, to keep the
 * list payload light), so editing must fetch the full workflow — including
 * its real steps — before the form mounts. Without this, the form would
 * silently fall back to a single blank step and saving would wipe out the
 * workflow's real configuration.
 */
function WorkflowForm({ record, onSubmit, onCancel }) {
  const [fullRecord, setFullRecord] = useState(null);
  const [loading, setLoading] = useState(Boolean(record));

  useEffect(() => {
    if (!record) {
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    workflowService
      .get(record.id)
      .then((full) => active && setFullRecord(full))
      .catch(() => active && setFullRecord(record))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [record]);

  if (loading) return <Spinner label="Loading workflow..." />;

  return <WorkflowFormFields record={record ? fullRecord : null} onSubmit={onSubmit} onCancel={onCancel} />;
}

function WorkflowFormFields({ record, onSubmit, onCancel }) {
  const [saving, setSaving] = useState(false);

  const { options: approvalTypes } = useOptions(() => lookupService.approvalTypes(), []);
  const { options: roles } = useOptions(() => lookupService.roles(), []);
  const { options: designations } = useOptions(() => lookupService.designations(), []);
  const { options: users } = useOptions(() => lookupService.managers(), []);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(workflowSchema),
    defaultValues: {
      approval_type_id: record?.approval_type_id ? String(record.approval_type_id) : '',
      name: record?.name || '',
      description: record?.description || '',
      min_amount: record?.min_amount ?? '',
      max_amount: record?.max_amount ?? '',
      is_default: record?.is_default || false,
      status: record ? record.status : 1,
      steps:
        record?.steps?.length > 0
          ? record.steps.map((s) => ({
              name: s.name,
              approver_type: s.approver_type,
              approver_id: s.approver_id ? String(s.approver_id) : '',
            }))
          : [{ name: '', approver_type: 'reporting_manager', approver_id: '' }],
    },
  });

  const { fields, append, remove, move } = useFieldArray({ control, name: 'steps' });

  const approvalTypeId = watch('approval_type_id');
  const status = watch('status');

  const submit = async (values) => {
    const payload = {
      approval_type_id: values.approval_type_id,
      name: values.name,
      description: values.description || null,
      min_amount: values.min_amount === '' ? null : values.min_amount,
      max_amount: values.max_amount === '' ? null : values.max_amount,
      is_default: values.is_default,
      status: values.status,
      steps: values.steps.map((s) => ({
        name: s.name,
        approver_type: s.approver_type,
        approver_id: NO_APPROVER_SELECT_TYPES.includes(s.approver_type) ? null : s.approver_id || null,
      })),
    };
    setSaving(true);
    try {
      await onSubmit(payload);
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
            label="Approval Type"
            required
            options={approvalTypes}
            placeholder="Select approval type"
            error={errors.approval_type_id}
            value={approvalTypeId}
            {...register('approval_type_id')}
          />
        </div>
        <div className="col-md-6">
          <FormInput label="Workflow Name" required error={errors.name} {...register('name')} />
        </div>
        <div className="col-12">
          <FormInput label="Description" error={errors.description} {...register('description')} />
        </div>
      </div>

      <div className="row align-items-end">
        <div className="col-md-3">
          <FormInput
            label="Min Amount"
            hint="For amount-based routing"
            error={errors.min_amount}
            {...register('min_amount')}
          />
        </div>
        <div className="col-md-3">
          <FormInput label="Max Amount" error={errors.max_amount} {...register('max_amount')} />
        </div>
        <div className="col-md-3">
          <FormSelect
            label="Status"
            options={STATUS_OPTIONS}
            placeholder="Select status"
            error={errors.status}
            value={String(status ?? '')}
            {...register('status', { valueAsNumber: true })}
          />
        </div>
        <div className="col-md-3">
          <div className="form-check mb-3">
            <input
              className="form-check-input"
              type="checkbox"
              id="is_default"
              {...register('is_default')}
            />
            <label className="form-check-label" htmlFor="is_default">
              Default workflow
            </label>
          </div>
        </div>
      </div>

      <hr />
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="fw-bold text-uppercase text-muted small mb-0">Approval Steps</h6>
        <button
          type="button"
          className="btn btn-sm btn-outline-primary"
          onClick={() => append({ name: '', approver_type: 'reporting_manager', approver_id: '' })}
        >
          <i className="bi bi-plus-lg me-1" /> Add Step
        </button>
      </div>

      {typeof errors.steps?.message === 'string' && (
        <div className="alert alert-danger py-2 small">{errors.steps.message}</div>
      )}

      {fields.map((field, index) => (
        <StepRow
          key={field.id}
          index={index}
          register={register}
          watch={watch}
          setValue={setValue}
          errors={errors}
          roles={roles}
          designations={designations}
          users={users}
          isFirst={index === 0}
          isLast={index === fields.length - 1}
          onRemove={() => remove(index)}
          onMoveUp={() => move(index, index - 1)}
          onMoveDown={() => move(index, index + 1)}
        />
      ))}

      <FormActions
        onCancel={onCancel}
        saving={saving}
        submitLabel={record ? 'Update Workflow' : 'Create Workflow'}
      />
    </form>
  );
}

export default function Workflows({ isEmbedded = false }) {
  const { options: typeFilter } = useOptions(() => lookupService.approvalTypes(), []);

  const columns = [
    {
      key: 'name',
      label: 'Workflow',
      sortable: true,
      render: (r) => <span className="fw-semibold">{r.name}</span>,
    },
    { key: 'approval_type', label: 'Approval Type', render: (r) => r.approval_type?.name || '—' },
    {
      key: 'range',
      label: 'Amount Range',
      render: (r) =>
        r.min_amount || r.max_amount ? (
          <span className="small">
            {r.min_amount ?? '0'} – {r.max_amount ?? '∞'}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'steps_count',
      label: 'Steps',
      render: (r) => <span className="badge text-bg-light">{r.steps_count ?? 0}</span>,
    },
    {
      key: 'is_default',
      label: 'Default',
      render: (r) =>
        r.is_default ? (
          <span className="badge text-bg-info">Default</span>
        ) : (
          <span className="text-muted">—</span>
        ),
    },
    {
      key: 'status',
      label: 'Status',
      sortable: true,
      render: (r) => <StatusBadge status={r.status} />,
    },
  ];

  return (
    <ResourceListPage
      isEmbedded={isEmbedded}
      title="Workflows"
      subtitle="Configure multi-step approval chains per approval type"
      entityName="Workflow"
      service={workflowService}
      crudOptions={{ initialSort: { by: 'name', dir: 'asc' } }}
      columns={columns}
      searchPlaceholder="Search workflows..."
      permissions={{
        create: 'workflows.create',
        edit: 'workflows.edit',
        delete: 'workflows.delete',
      }}
      createLabel="New Workflow"
      modalSize="xl"
      renderForm={(props) => <WorkflowForm {...props} />}
      renderFilters={({ filters, setFilters }) => (
        <>
          <select
            className="form-select form-select-sm"
            style={{ minWidth: 170 }}
            value={filters.approval_type_id ?? ''}
            onChange={(e) =>
              setFilters((f) => ({ ...f, approval_type_id: e.target.value }))
            }
          >
            <option value="">All Approval Types</option>
            {typeFilter.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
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
