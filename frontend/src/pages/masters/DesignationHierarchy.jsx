import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import useAuth from '../../hooks/useAuth';
import useOptions from '../../hooks/useOptions';
import { companyService, designationService } from '../../services/masters';
import { alertError } from '../../utils/swal';
import PageHeader from '../../components/ui/PageHeader';
import FormSelect from '../../components/ui/FormSelect';
import Spinner from '../../components/ui/Spinner';
import Button from '../../components/ui/Button';

const UNASSIGNED = 'unassigned';
const MAX_LEVEL = 99;

/**
 * Visual, drag-and-drop replacement for typing a raw "level" number on a
 * designation. Designations are grouped into rows by level (1 = most
 * senior, top of the chart); dragging a card onto another row changes its
 * level, and the row-level up/down arrows swap an entire tier's seniority
 * in one move. Nothing here is typed by hand.
 */
export default function DesignationHierarchy() {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canEdit = hasPermission('designations.edit');

  const { options: companies } = useOptions(() => companyService.options(), []);
  const companyOptions = useMemo(
    () => [{ value: UNASSIGNED, label: '— Unassigned (No Company) —' }, ...companies],
    [companies]
  );

  const [companyId, setCompanyId] = useState('');
  const [allDesignations, setAllDesignations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [phantomLevels, setPhantomLevels] = useState([]);
  const [dragOverLevel, setDragOverLevel] = useState(null);

  const loadAll = () => {
    setLoading(true);
    return designationService
      .list({ per_page: 500, sort_by: 'level', sort_dir: 'asc' })
      .then((res) => setAllDesignations(res.data || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadAll();
  }, []);

  // Pick a default company once the option list arrives.
  useEffect(() => {
    if (!companyId && companyOptions.length > 0) {
      setCompanyId(companyOptions[0].value);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [companyOptions]);

  useEffect(() => {
    setPhantomLevels([]);
  }, [companyId]);

  const companyDesignations = useMemo(() => {
    if (!companyId) return [];
    return allDesignations.filter((d) =>
      companyId === UNASSIGNED ? !d.company_id : String(d.company_id) === String(companyId)
    );
  }, [allDesignations, companyId]);

  const rows = useMemo(() => {
    const byLevel = new Map();
    companyDesignations.forEach((d) => {
      if (!byLevel.has(d.level)) byLevel.set(d.level, []);
      byLevel.get(d.level).push(d);
    });
    phantomLevels.forEach((lvl) => {
      if (!byLevel.has(lvl)) byLevel.set(lvl, []);
    });
    return [...byLevel.entries()].sort((a, b) => a[0] - b[0]);
  }, [companyDesignations, phantomLevels]);

  const applyLocal = (updates) => {
    const map = new Map(updates.map((u) => [u.id, u.level]));
    setAllDesignations((prev) => prev.map((d) => (map.has(d.id) ? { ...d, level: map.get(d.id) } : d)));
  };

  const persist = async (items, revert) => {
    try {
      await designationService.reorder(items);
    } catch {
      applyLocal(revert);
    }
  };

  const handleDrop = (designationId, targetLevel) => {
    setDragOverLevel(null);
    const designation = allDesignations.find((d) => d.id === designationId);
    if (!designation || designation.level === targetLevel) return;

    const revert = [{ id: designationId, level: designation.level }];
    applyLocal([{ id: designationId, level: targetLevel }]);
    toast.success(`${designation.name} moved to Level ${targetLevel}.`);
    persist([{ id: designationId, level: targetLevel }], revert);
  };

  const swapLevels = (levelA, levelB) => {
    const groupA = companyDesignations.filter((d) => d.level === levelA);
    const groupB = companyDesignations.filter((d) => d.level === levelB);
    const items = [
      ...groupA.map((d) => ({ id: d.id, level: levelB })),
      ...groupB.map((d) => ({ id: d.id, level: levelA })),
    ];
    if (items.length === 0) return;
    const revert = [
      ...groupA.map((d) => ({ id: d.id, level: levelA })),
      ...groupB.map((d) => ({ id: d.id, level: levelB })),
    ];
    applyLocal(items);
    persist(items, revert);
  };

  const moveRow = (index, direction) => {
    const target = rows[index + direction];
    if (!target) return;
    swapLevels(rows[index][0], target[0]);
  };

  const addLevelAtTop = async () => {
    const levels = rows.map(([lvl]) => lvl);
    const minLevel = levels.length ? Math.min(...levels) : 1;

    if (minLevel > 1) {
      setPhantomLevels((prev) => [...prev, minLevel - 1]);
      return;
    }

    const items = companyDesignations.map((d) => ({ id: d.id, level: d.level + 1 }));
    if (items.some((i) => i.level > MAX_LEVEL)) {
      await alertError('Cannot add a level above — the hierarchy is already at its maximum depth.');
      return;
    }
    const revert = companyDesignations.map((d) => ({ id: d.id, level: d.level }));
    applyLocal(items);
    setPhantomLevels((prev) => [...prev, 1]);
    if (items.length) await persist(items, revert);
  };

  const addLevelAtBottom = () => {
    const levels = rows.map(([lvl]) => lvl);
    const maxLevel = levels.length ? Math.max(...levels) : 0;
    if (maxLevel >= MAX_LEVEL) return;
    setPhantomLevels((prev) => [...prev, maxLevel + 1]);
  };

  const removePhantomRow = (level) => {
    setPhantomLevels((prev) => prev.filter((l) => l !== level));
  };

  return (
    <div>
      <PageHeader
        title="Designation Hierarchy"
        subtitle="Drag a designation onto another level to change its seniority — no numbers to type."
      >
        <Button variant="outline-secondary" icon="bi-arrow-left" onClick={() => navigate('/designations')}>
          Back to Designations
        </Button>
      </PageHeader>

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-body">
          <div className="row">
            <div className="col-md-4">
              <FormSelect
                label="Company"
                options={companyOptions}
                placeholder="Select a company"
                value={companyId}
                onChange={(e) => setCompanyId(e.target.value)}
              />
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <Spinner fullPage label="Loading hierarchy..." />
      ) : !companyId ? (
        <p className="text-muted">Select a company to view its hierarchy.</p>
      ) : (
        <div className="card border-0 shadow-sm">
          <div className="card-body">
            {canEdit && (
              <div className="d-flex justify-content-center mb-2">
                <Button variant="outline-primary" className="btn-sm" icon="bi-plus-lg" onClick={addLevelAtTop}>
                  Add Level at Top
                </Button>
              </div>
            )}

            {rows.length === 0 && (
              <p className="text-muted text-center mb-0">No designations yet for this company.</p>
            )}

            {rows.map(([level, items], index) => (
              <div key={level}>
                {index > 0 && (
                  <div className="d-flex justify-content-center">
                    <i className="bi bi-arrow-down text-muted fs-5" />
                  </div>
                )}
                <div
                  className={`border rounded-3 p-3 mb-2 ${dragOverLevel === level ? 'border-primary bg-primary-subtle' : 'bg-light-subtle'}`}
                  onDragOver={(e) => {
                    if (!canEdit) return;
                    e.preventDefault();
                    setDragOverLevel(level);
                  }}
                  onDragLeave={() => setDragOverLevel((l) => (l === level ? null : l))}
                  onDrop={(e) => {
                    if (!canEdit) return;
                    e.preventDefault();
                    const id = Number(e.dataTransfer.getData('text/plain'));
                    if (id) handleDrop(id, level);
                  }}
                >
                  <div className="d-flex align-items-center mb-2">
                    <span className="badge text-bg-primary rounded-pill me-2">Level {level}</span>
                    <span className="text-muted small">{items.length} designation{items.length === 1 ? '' : 's'}</span>
                    {canEdit && (
                      <div className="ms-auto btn-group btn-group-sm">
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={index === 0}
                          onClick={() => moveRow(index, -1)}
                          title="Move this tier up (more senior)"
                        >
                          <i className="bi bi-arrow-up" />
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline-secondary"
                          disabled={index === rows.length - 1}
                          onClick={() => moveRow(index, 1)}
                          title="Move this tier down (less senior)"
                        >
                          <i className="bi bi-arrow-down" />
                        </button>
                        {items.length === 0 && (
                          <button
                            type="button"
                            className="btn btn-outline-danger"
                            onClick={() => removePhantomRow(level)}
                            title="Remove empty level"
                          >
                            <i className="bi bi-x-lg" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {items.length === 0 ? (
                    <div className="text-muted small fst-italic">Drop a designation here</div>
                  ) : (
                    <div className="d-flex flex-wrap gap-2">
                      {items.map((d) => (
                        <div
                          key={d.id}
                          draggable={canEdit}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', String(d.id));
                          }}
                          className="card shadow-sm"
                          style={{ width: 190, cursor: canEdit ? 'grab' : 'default', opacity: d.status ? 1 : 0.55 }}
                        >
                          <div className="card-body p-2">
                            <div className="fw-semibold small text-truncate" title={d.name}>
                              {canEdit && <i className="bi bi-grip-vertical text-muted me-1" />}
                              {d.name}
                            </div>
                            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                              {d.code || '—'}
                              {d.department?.name ? ` · ${d.department.name}` : ''}
                            </div>
                            <div className="small mt-1">
                              {d.approval_limit !== null && d.approval_limit !== undefined ? (
                                <span className="badge text-bg-light">Limit: {d.approval_limit}</span>
                              ) : (
                                <span className="badge text-bg-light">Unlimited</span>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {canEdit && (
              <div className="d-flex justify-content-center mt-2">
                <Button variant="outline-primary" className="btn-sm" icon="bi-plus-lg" onClick={addLevelAtBottom}>
                  Add Level at Bottom
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
