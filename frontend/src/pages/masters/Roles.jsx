import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import ResourceListPage from '../../components/crud/ResourceListPage';
import FormActions from '../../components/crud/FormActions';
import FormInput from '../../components/ui/FormInput';
import FormSelect from '../../components/ui/FormSelect';
import StatusBadge from '../../components/ui/StatusBadge';
import StatusFilter from '../../components/crud/StatusFilter';
import Spinner from '../../components/ui/Spinner';
import { roleService } from '../../services/masters';
import permissionService from '../../services/permissionService';
import { roleSchema } from '../../utils/validators';
import { extractValidationErrors } from '../../services/api';

const STATUS_OPTIONS = [
  { value: '1', label: 'Active' },
  { value: '0', label: 'Inactive' },
];

const moduleLabel = (m) => m.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

function RoleForm({ record, onSubmit, onCancel }) {
  const [saving, setSaving] = useState(false);
  const [groups, setGroups] = useState([]);
  const [selected, setSelected] = useState(() => new Set());
  const [loading, setLoading] = useState(true);

  const {
    register,
    handleSubmit,
    watch,
    setError,
    formState: { errors },
  } = useForm({
    resolver: yupResolver(roleSchema),
    defaultValues: {
      name: record?.name || '',
      description: record?.description || '',
      status: record ? record.status : 1,
    },
  });

  // Load the permission matrix, and (when editing) the role's assigned ids.
  useEffect(() => {
    let active = true;
    Promise.all([
      permissionService.grouped(),
      record ? roleService.get(record.id) : Promise.resolve(null),
    ])
      .then(([grouped, full]) => {
        if (!active) return;
        setGroups(grouped);
        if (full?.permissions) setSelected(new Set(full.permissions.map((p) => p.id)));
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [record]);

  const allIds = useMemo(() => groups.flatMap((g) => g.permissions.map((p) => p.id)), [groups]);

  const togglePermission = (id) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
  };

  const toggleModule = (group) => {
    const ids = group.permissions.map((p) => p.id);
    const allOn = ids.every((id) => selected.has(id));
    setSelected((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => (allOn ? next.delete(id) : next.add(id)));
      return next;
    });
  };

  const toggleAll = () => {
    setSelected((prev) => (prev.size === allIds.length ? new Set() : new Set(allIds)));
  };

  const submit = async (values) => {
    setSaving(true);
    try {
      await onSubmit({ ...values, permissions: Array.from(selected) });
    } catch (error) {
      Object.entries(extractValidationErrors(error)).forEach(([f, m]) =>
        setError(f, { type: 'server', message: m })
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner label="Loading permissions..." />;

  return (
    <form onSubmit={handleSubmit(submit)} noValidate>
      <div className="row">
        <div className="col-md-6">
          <FormInput label="Role Name" required error={errors.name} {...register('name')} />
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
          <FormInput label="Description" error={errors.description} {...register('description')} />
        </div>
      </div>

      {record?.is_system && (
        <div className="alert alert-info py-2 small">
          <i className="bi bi-info-circle me-1" />
          This is a system role — its identifier is protected, but you can still adjust its permissions.
        </div>
      )}

      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="fw-bold text-uppercase text-muted small mb-0">Permissions</h6>
        <div>
          <span className="badge text-bg-primary me-2">{selected.size} selected</span>
          <button type="button" className="btn btn-sm btn-outline-secondary" onClick={toggleAll}>
            {selected.size === allIds.length ? 'Clear all' : 'Select all'}
          </button>
        </div>
      </div>

      <div className="row g-2" style={{ maxHeight: 360, overflowY: 'auto' }}>
        {groups.map((group) => {
          const ids = group.permissions.map((p) => p.id);
          const allOn = ids.every((id) => selected.has(id));
          const someOn = ids.some((id) => selected.has(id));
          return (
            <div className="col-md-6" key={group.module}>
              <div className="border rounded-3 p-2 h-100">
                <div className="form-check border-bottom pb-1 mb-1">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id={`mod-${group.module}`}
                    checked={allOn}
                    ref={(el) => el && (el.indeterminate = !allOn && someOn)}
                    onChange={() => toggleModule(group)}
                  />
                  <label className="form-check-label fw-semibold small" htmlFor={`mod-${group.module}`}>
                    {moduleLabel(group.module)}
                  </label>
                </div>
                {group.permissions.map((p) => (
                  <div className="form-check" key={p.id}>
                    <input
                      className="form-check-input"
                      type="checkbox"
                      id={`perm-${p.id}`}
                      checked={selected.has(p.id)}
                      onChange={() => togglePermission(p.id)}
                    />
                    <label className="form-check-label small" htmlFor={`perm-${p.id}`}>
                      {p.name}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <FormActions onCancel={onCancel} saving={saving} submitLabel={record ? 'Update Role' : 'Create Role'} />
    </form>
  );
}

export default function Roles({ isEmbedded = false }) {
  const columns = [
    { key: 'name', label: 'Role', sortable: true, render: (r) => <span className="fw-semibold">{r.name}</span> },
    { key: 'slug', label: 'Slug', sortable: true, render: (r) => <code>{r.slug}</code> },
    { key: 'description', label: 'Description', render: (r) => r.description || '—' },
    {
      key: 'is_system',
      label: 'Type',
      render: (r) => (r.is_system ? <span className="badge text-bg-secondary">System</span> : <span className="badge text-bg-light">Custom</span>),
    },
    { key: 'permissions_count', label: 'Permissions', render: (r) => <span className="badge text-bg-primary">{r.permissions_count ?? 0}</span> },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <ResourceListPage
      isEmbedded={isEmbedded}
      title="Roles"
      subtitle="Manage roles and their permissions"
      entityName="Role"
      service={roleService}
      crudOptions={{ initialSort: { by: 'name', dir: 'asc' } }}
      columns={columns}
      searchPlaceholder="Search roles..."
      permissions={{ create: 'roles.create', edit: 'roles.edit', delete: 'roles.delete' }}
      createLabel="New Role"
      modalSize="lg"
      renderForm={(props) => <RoleForm {...props} />}
      canDeleteRow={(r) => !r.is_system}
      renderFilters={({ filters, setFilters }) => (
        <StatusFilter value={filters.status ?? ''} onChange={(v) => setFilters((f) => ({ ...f, status: v }))} />
      )}
    />
  );
}
