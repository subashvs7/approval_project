import { useEffect, useState } from 'react';
import { alertSuccess } from '../utils/swal';
import useAuth from '../hooks/useAuth';
import settingService from '../services/settingService';
import PageHeader from '../components/ui/PageHeader';
import Spinner from '../components/ui/Spinner';
import Button from '../components/ui/Button';

const GROUP_META = {
  general: { label: 'General', icon: 'bi-sliders' },
  approval: { label: 'Approval', icon: 'bi-check2-square' },
  notifications: { label: 'Notifications', icon: 'bi-bell' },
};

const groupLabel = (g) => GROUP_META[g]?.label || g.replace(/\b\w/g, (c) => c.toUpperCase());

export default function Settings() {
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('settings.edit');

  const [groups, setGroups] = useState([]);
  const [values, setValues] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    settingService
      .index()
      .then((data) => {
        setGroups(data);
        const initial = {};
        data.forEach((g) => g.settings.forEach((s) => (initial[s.key] = s.value)));
        setValues(initial);
      })
      .finally(() => setLoading(false));
  }, []);

  const setValue = (key, value) => setValues((v) => ({ ...v, [key]: value }));

  const save = async () => {
    setSaving(true);
    try {
      const payload = Object.entries(values).map(([key, value]) => ({ key, value }));
      await settingService.update(payload);
      await alertSuccess('Settings saved.');
    } finally {
      setSaving(false);
    }
  };

  const renderField = (s) => {
    const value = values[s.key];
    switch (s.type) {
      case 'boolean':
        return (
          <div className="form-check form-switch">
            <input
              className="form-check-input"
              type="checkbox"
              role="switch"
              id={s.key}
              checked={Boolean(value)}
              disabled={!canEdit}
              onChange={(e) => setValue(s.key, e.target.checked)}
            />
            <label className="form-check-label small text-muted" htmlFor={s.key}>
              {value ? 'Enabled' : 'Disabled'}
            </label>
          </div>
        );
      case 'select':
        return (
          <select
            className="form-select"
            value={value ?? ''}
            disabled={!canEdit}
            onChange={(e) => setValue(s.key, e.target.value)}
          >
            {s.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        );
      case 'text':
        return (
          <textarea
            className="form-control"
            rows={3}
            value={value ?? ''}
            disabled={!canEdit}
            onChange={(e) => setValue(s.key, e.target.value)}
          />
        );
      case 'number':
        return (
          <input
            type="number"
            className="form-control"
            value={value ?? ''}
            disabled={!canEdit}
            onChange={(e) => setValue(s.key, e.target.value)}
          />
        );
      default:
        return (
          <input
            type="text"
            className="form-control"
            value={value ?? ''}
            disabled={!canEdit}
            onChange={(e) => setValue(s.key, e.target.value)}
          />
        );
    }
  };

  if (loading) return <Spinner fullPage label="Loading settings..." />;

  return (
    <div>
      <PageHeader title="System Settings" subtitle="Configure application behaviour">
        {canEdit && (
          <Button icon="bi-save" loading={saving} onClick={save}>
            Save Changes
          </Button>
        )}
      </PageHeader>

      <div className="row g-3">
        {groups.map((group) => (
          <div className="col-lg-6" key={group.group}>
            <div className="card border-0 shadow-sm h-100">
              <div className="card-header bg-white fw-semibold">
                <i className={`bi ${GROUP_META[group.group]?.icon || 'bi-gear'} me-2`} />
                {groupLabel(group.group)}
              </div>
              <div className="card-body">
                {group.settings.map((s) => (
                  <div className="mb-3" key={s.key}>
                    <label className="form-label fw-semibold mb-1">{s.label}</label>
                    {renderField(s)}
                    {s.description && <div className="form-text">{s.description}</div>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
