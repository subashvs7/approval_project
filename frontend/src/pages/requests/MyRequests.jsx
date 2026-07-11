import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import { alertSuccess, alertError } from '../../utils/swal';
import useAuth from '../../hooks/useAuth';
import useCrud from '../../hooks/useCrud';
import PageHeader from '../../components/ui/PageHeader';
import SearchInput from '../../components/ui/SearchInput';
import DataTable from '../../components/ui/DataTable';
import Pagination from '../../components/ui/Pagination';
import Modal from '../../components/ui/Modal';
import Button from '../../components/ui/Button';
import FormInput from '../../components/ui/FormInput';
import FormSelect from '../../components/ui/FormSelect';
import FormActions from '../../components/crud/FormActions';
import RequestStatusBadge from '../../components/requests/RequestStatusBadge';
import RequestDetailModal from '../../components/requests/RequestDetailModal';
import requestService from '../../services/requestService';
import lookupService from '../../services/lookupService';
import { makeRequestSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';
import attachmentService from '../../services/attachmentService';

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];
const STATUS_OPTIONS = ['draft', 'pending', 'approved', 'rejected', 'returned', 'cancelled'];

function RequestForm({ record, types, onSubmit, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [files, setFiles] = useState([]);

  // Determine whether the currently-selected type requires an amount.
  const initialType = types.find((t) => String(t.value) === String(record?.approval_type_id));
  const [requiresAmount, setRequiresAmount] = useState(Boolean(initialType?.requires_amount));

  const schema = useMemo(() => makeRequestSchema(requiresAmount), [requiresAmount]);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(schema),
    defaultValues: {
      approval_type_id: record?.approval_type_id ? String(record.approval_type_id) : '',
      title: record?.title || '',
      description: record?.description || '',
      amount: record?.amount ?? '',
      priority: record?.priority || 'medium',
    },
  });

  const submit = async (values) => {
    setSaving(true);
    try {
      await onSubmit({ ...values, amount: values.amount === '' ? null : values.amount }, files);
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
            options={types}
            placeholder="Select type"
            error={errors.approval_type_id}
            value={watch('approval_type_id')}
            {...register('approval_type_id', {
              onChange: (e) => {
                const t = types.find((x) => String(x.value) === e.target.value);
                setRequiresAmount(Boolean(t?.requires_amount));
              },
            })}
          />
        </div>
        <div className="col-md-6">
          <FormSelect
            label="Priority"
            options={PRIORITY_OPTIONS}
            error={errors.priority}
            value={watch('priority')}
            {...register('priority')}
          />
        </div>
        <div className="col-12">
          <FormInput label="Title" required error={errors.title} {...register('title')} />
        </div>
        {requiresAmount && (
          <div className="col-md-4">
            <FormInput label="Amount" required error={errors.amount} {...register('amount')} />
          </div>
        )}
        <div className="col-12">
          <label className="form-label fw-semibold">Description</label>
          <textarea
            className={`form-control ${errors.description ? 'is-invalid' : ''}`}
            rows={4}
            {...register('description')}
          />
          {errors.description && <div className="invalid-feedback d-block">{errors.description.message}</div>}
        </div>
        <div className="col-12">
          <label className="form-label fw-semibold">Attachments</label>
          <input
            type="file"
            multiple
            className="form-control"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.jpg,.jpeg,.png,.gif,.webp"
            onChange={(e) => setFiles(Array.from(e.target.files || []))}
          />
          <div className="form-text">You can attach multiple files. Max size 5MB each.</div>
        </div>
      </div>
      <FormActions onCancel={onCancel} saving={saving} submitLabel={record ? 'Save Changes' : 'Create Draft'} />
    </form>
  );
}

export default function MyRequests({ isEmbedded = false }) {
  const { hasPermission } = useAuth();
  const crud = useCrud(requestService, { initialSort: { by: 'created_at', dir: 'desc' } });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [detailId, setDetailId] = useState(null);

  // Approval types (with requires_amount) for the create/edit form.
  const [typeOptions, setTypeOptions] = useState([]);
  useEffect(() => {
    lookupService.approvalTypes().then((rows) =>
      setTypeOptions(rows.map((t) => ({ value: String(t.id), label: t.label, requires_amount: t.requires_amount })))
    );
  }, []);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (row) => {
    setEditing(row);
    setFormOpen(true);
  };

  const submitForm = async (payload, files) => {
    const wasEditing = Boolean(editing);
    let result;
    if (editing) result = await crud.update(editing.id, payload);
    else result = await crud.create(payload);

    setFormOpen(false);
    setEditing(null);

    if (files && files.length > 0) {
      try {
        await attachmentService.upload(result.id, files);
      } catch (err) {
        await alertError('Request saved, but some files failed to upload.');
        return;
      }
    }

    await alertSuccess(`Request ${wasEditing ? 'updated' : 'created'}.`);
  };

  const columns = [
    { key: 'request_number', label: 'Number', sortable: true, render: (r) => <span className="fw-semibold">{r.request_number}</span> },
    { key: 'title', label: 'Title', sortable: true },
    { key: 'approval_type', label: 'Type', render: (r) => r.approval_type?.name || '—' },
    { key: 'amount', label: 'Amount', sortable: true, render: (r) => (r.amount ? r.amount : '—') },
    { key: 'request_status', label: 'Status', render: (r) => <RequestStatusBadge status={r.request_status} /> },
    { key: 'created_at', label: 'Created', sortable: true, render: (r) => new Date(r.created_at).toLocaleDateString() },
  ];

  const actions = (row) => (
    <>
      <button className="btn btn-sm btn-light me-1" title="View" onClick={() => setDetailId(row.id)}>
        <i className="bi bi-eye" />
      </button>
      {['draft', 'returned'].includes(row.request_status) && hasPermission('requests.edit') && (
        <button className="btn btn-sm btn-light" title="Edit" onClick={() => openEdit(row)}>
          <i className="bi bi-pencil" />
        </button>
      )}
    </>
  );

  return (
    <div>
      {!isEmbedded && (
        <PageHeader title="My Requests" subtitle="Create and track your approval requests">
          {hasPermission('requests.create') && (
            <Button icon="bi-plus-lg" onClick={openCreate}>
              New Request
            </Button>
          )}
        </PageHeader>
      )}

      <div className={`card border-0 ${isEmbedded ? '' : 'shadow-sm'}`}>
        <div className="card-body border-bottom d-flex flex-wrap gap-2 align-items-center justify-content-between">
          <div className="d-flex flex-wrap gap-2 align-items-center flex-grow-1">
            <SearchInput onSearch={crud.setSearch} placeholder="Search by title or number..." />
          <select
            className="form-select form-select-sm"
            style={{ minWidth: 150 }}
            value={crud.filters.request_status ?? ''}
            onChange={(e) => crud.setFilters((f) => ({ ...f, request_status: e.target.value }))}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s} className="text-capitalize">
                {s}
              </option>
            ))}
          </select>
          </div>
          {isEmbedded && hasPermission('requests.create') && (
            <Button icon="bi-plus-lg" onClick={openCreate}>
              New Request
            </Button>
          )}
        </div>

        <DataTable
          columns={columns}
          rows={crud.rows}
          loading={crud.loading}
          sort={crud.sort}
          onSort={crud.toggleSort}
          actions={actions}
          emptyText="You have no requests yet."
        />
        <Pagination meta={crud.pagination} onPageChange={crud.setPage} />
      </div>

      <Modal open={formOpen} title={editing ? 'Edit Request' : 'New Request'} size="lg" onClose={() => setFormOpen(false)}>
        {formOpen && (
          <RequestForm
            record={editing}
            types={typeOptions}
            onSubmit={submitForm}
            onCancel={() => setFormOpen(false)}
          />
        )}
      </Modal>

      <RequestDetailModal
        open={Boolean(detailId)}
        requestId={detailId}
        mode="requester"
        onClose={() => setDetailId(null)}
        onChanged={crud.refetch}
      />
    </div>
  );
}
