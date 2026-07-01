import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import ResourceListPage from '../../components/crud/ResourceListPage';
import FormActions from '../../components/crud/FormActions';
import FormInput from '../../components/ui/FormInput';
import FormSelect from '../../components/ui/FormSelect';
import StatusBadge from '../../components/ui/StatusBadge';
import StatusFilter from '../../components/crud/StatusFilter';
import { notificationTemplateService } from '../../services/masters';
import { notificationTemplateSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
];
const CHANNEL_OPTIONS = [
  { value: 'in_app', label: 'In-App only' },
  { value: 'email', label: 'Email only' },
  { value: 'both', label: 'In-App + Email' },
];

function TemplateForm({ record, onSubmit, onCancel }) {
  const [saving, setSaving] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(notificationTemplateSchema),
    defaultValues: {
      code: record?.code || '',
      name: record?.name || '',
      channel: record?.channel || 'both',
      subject: record?.subject || '',
      body: record?.body || '',
      status: record ? record.status : 1,
    },
  });

  useEffect(() => {
    let active = true;
    if (!record) {
      notificationTemplateService
        .nextCode()
        .then((code) => active && setValue('code', code))
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [record, setValue]);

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
          <FormInput label="Code" required hint="e.g. approval_assigned" error={errors.code} {...register('code')} />
        </div>
        <div className="col-md-6">
          <FormInput label="Name" required error={errors.name} {...register('name')} />
        </div>
        <div className="col-md-6">
          <FormSelect
            label="Channel"
            required
            options={CHANNEL_OPTIONS}
            error={errors.channel}
            value={watch('channel')}
            {...register('channel')}
          />
        </div>
        <div className="col-md-6">
          <FormSelect
            label="Status"
            options={STATUS_OPTIONS}
            placeholder="Select status"
            error={errors.status}
            value={String(watch('status') ?? '')}
            {...register('status', { valueAsNumber: true })}
          />
        </div>
        <div className="col-12">
          <FormInput label="Subject" required error={errors.subject} {...register('subject')} />
        </div>
        <div className="col-12">
          <label className="form-label fw-semibold">
            Body<span className="text-danger ms-1">*</span>
          </label>
          <textarea className={`form-control ${errors.body ? 'is-invalid' : ''}`} rows={4} {...register('body')} />
          {errors.body && <div className="invalid-feedback d-block">{errors.body.message}</div>}
          <div className="form-text">
            Placeholders: <code>{'{{request_number}}'}</code> <code>{'{{title}}'}</code>{' '}
            <code>{'{{requester}}'}</code> <code>{'{{step_name}}'}</code> <code>{'{{remarks}}'}</code>
          </div>
        </div>
      </div>
      <FormActions onCancel={onCancel} saving={saving} />
    </form>
  );
}

const CHANNEL_BADGE = {
  in_app: 'text-bg-secondary',
  email: 'text-bg-info',
  both: 'text-bg-primary',
};

export default function NotificationTemplates({ isEmbedded = false }) {
  const columns = [
    { key: 'name', label: 'Name', sortable: true, render: (r) => <span className="fw-semibold">{r.name}</span> },
    { key: 'code', label: 'Code', sortable: true, render: (r) => <code>{r.code}</code> },
    {
      key: 'channel',
      label: 'Channel',
      render: (r) => <span className={`badge ${CHANNEL_BADGE[r.channel]}`}>{r.channel}</span>,
    },
    { key: 'subject', label: 'Subject' },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <ResourceListPage
      isEmbedded={isEmbedded}
      title="Notification Templates"
      subtitle="Configure the messages sent for each event"
      entityName="Notification Template"
      service={notificationTemplateService}
      crudOptions={{ initialSort: { by: 'name', dir: 'asc' } }}
      columns={columns}
      searchPlaceholder="Search templates..."
      permissions={{ create: 'settings.edit', edit: 'settings.edit', delete: 'settings.edit' }}
      createLabel="New Template"
      renderForm={(props) => <TemplateForm {...props} />}
      renderFilters={({ filters, setFilters }) => (
        <StatusFilter value={filters.status ?? ''} onChange={(v) => setFilters((f) => ({ ...f, status: v }))} />
      )}
    />
  );
}
