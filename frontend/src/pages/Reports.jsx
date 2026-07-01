import { useEffect, useState } from 'react';
import useAuth from '../hooks/useAuth';
import useOptions from '../hooks/useOptions';
import PageHeader from '../components/ui/PageHeader';
import StatCard from '../components/ui/StatCard';
import Spinner from '../components/ui/Spinner';
import Button from '../components/ui/Button';
import BarChart from '../components/dashboard/BarChart';
import RequestStatusBadge from '../components/requests/RequestStatusBadge';
import reportService from '../services/reportService';
import lookupService from '../services/lookupService';

const STATUSES = ['pending', 'approved', 'rejected', 'returned', 'cancelled', 'draft'];
const EMPTY_FILTERS = {
  date_from: '',
  date_to: '',
  request_status: '',
  approval_type_id: '',
  department_id: '',
};

export default function Reports() {
  const { hasPermission } = useAuth();
  const canExport = hasPermission('reports.export');

  const [mode, setMode] = useState('summary');
  const [groupBy, setGroupBy] = useState('approval_type');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [dimensions, setDimensions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [detailed, setDetailed] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState('');

  const { options: types } = useOptions(() => lookupService.approvalTypes(), []);
  const { options: departments } = useOptions(() => lookupService.departments(), []);

  const cleanParams = () => {
    const p = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''));
    if (mode === 'summary') p.group_by = groupBy;
    return p;
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    setMode('summary');
    setGroupBy('approval_type');
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = cleanParams();
    const call = mode === 'summary' ? reportService.summary(params) : reportService.detailed(params);
    call
      .then((data) => {
        if (!active) return;
        if (mode === 'summary') {
          setSummary(data);
          setDimensions(data.dimensions);
        } else {
          setDetailed(data);
        }
      })
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, groupBy, filters]);

  const runExport = async (format) => {
    setExporting(format);
    try {
      await reportService.export({ ...cleanParams(), report: mode }, format);
    } finally {
      setExporting('');
    }
  };

  const totals = summary?.totals;

  return (
    <div className="aps-print-area">
      <PageHeader title="Reports" subtitle="Analyse and export approval data">
        <div className="no-print d-flex gap-2">
          <Button variant="outline-secondary" icon="bi-printer" onClick={() => window.print()}>
            Print
          </Button>
          {canExport && (
            <>
              <Button variant="outline-success" icon="bi-file-earmark-excel" loading={exporting === 'csv'} onClick={() => runExport('csv')}>
                Excel
              </Button>
              <Button variant="outline-danger" icon="bi-file-earmark-pdf" loading={exporting === 'pdf'} onClick={() => runExport('pdf')}>
                PDF
              </Button>
            </>
          )}
        </div>
      </PageHeader>

      {/* Controls */}
      <div className="card border-0 shadow-sm mb-3 no-print">
        <div className="card-body">
          <div className="row g-2 align-items-end">
            <div className="col-md-2">
              <label className="form-label small fw-semibold">View</label>
              <select className="form-select form-select-sm" value={mode} onChange={(e) => setMode(e.target.value)}>
                <option value="summary">Summary</option>
                <option value="detailed">Detailed</option>
              </select>
            </div>
            {mode === 'summary' && (
              <div className="col-md-2">
                <label className="form-label small fw-semibold">Group by</label>
                <select className="form-select form-select-sm" value={groupBy} onChange={(e) => setGroupBy(e.target.value)}>
                  {(dimensions.length ? dimensions : [{ value: 'approval_type', label: 'Approval Type' }]).map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Type</label>
              <select className="form-select form-select-sm" value={filters.approval_type_id} onChange={(e) => setFilters((f) => ({ ...f, approval_type_id: e.target.value }))}>
                <option value="">All</option>
                {types.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Department</label>
              <select className="form-select form-select-sm" value={filters.department_id} onChange={(e) => setFilters((f) => ({ ...f, department_id: e.target.value }))}>
                <option value="">All</option>
                {departments.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2">
              <label className="form-label small fw-semibold">Status</label>
              <select className="form-select form-select-sm text-capitalize" value={filters.request_status} onChange={(e) => setFilters((f) => ({ ...f, request_status: e.target.value }))}>
                <option value="">All</option>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-2 col-6">
              <label className="form-label small fw-semibold">From</label>
              <input type="date" className="form-control form-control-sm" value={filters.date_from} onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value }))} />
            </div>
            <div className="col-md-2 col-6">
              <label className="form-label small fw-semibold">To</label>
              <input type="date" className="form-control form-control-sm" value={filters.date_to} onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value }))} />
            </div>
            <div className="col-md-2">
              <button type="button" className="btn btn-sm btn-light w-100" onClick={handleReset}>
                <i className="bi bi-arrow-counterclockwise me-1" /> Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <Spinner fullPage label="Generating report..." />
      ) : mode === 'summary' ? (
        <SummaryView summary={summary} totals={totals} groupByLabel={dimensions.find((d) => d.value === groupBy)?.label || 'Group'} />
      ) : (
        <DetailedView detailed={detailed} />
      )}
    </div>
  );
}

function SummaryView({ summary, totals, groupByLabel }) {
  const rows = summary?.rows || [];
  const chartData = rows.map((r) => ({ label: r.label, count: r.total }));

  return (
    <>
      <div className="row g-3 mb-3">
        <div className="col-6 col-xl-3"><StatCard title="Total Requests" value={totals?.total ?? 0} icon="bi-file-earmark-text" variant="primary" /></div>
        <div className="col-6 col-xl-3"><StatCard title="Approved" value={totals?.approved ?? 0} icon="bi-check-circle" variant="success" /></div>
        <div className="col-6 col-xl-3"><StatCard title="Pending" value={totals?.pending ?? 0} icon="bi-hourglass-split" variant="warning" /></div>
        <div className="col-6 col-xl-3"><StatCard title="Total Amount" value={Number(totals?.total_amount ?? 0).toLocaleString()} icon="bi-cash-stack" variant="info" /></div>
      </div>

      <div className="card border-0 shadow-sm mb-3">
        <div className="card-header bg-white fw-semibold">Requests by {groupByLabel}</div>
        <div className="card-body">
          <BarChart data={chartData} />
        </div>
      </div>

      <div className="card border-0 shadow-sm">
        <div className="table-responsive">
          <table className="table table-hover mb-0 align-middle">
            <thead className="table-light">
              <tr>
                <th>{groupByLabel}</th>
                <th className="text-end">Total</th>
                <th className="text-end">Pending</th>
                <th className="text-end">Approved</th>
                <th className="text-end">Rejected</th>
                <th className="text-end">Returned</th>
                <th className="text-end">Cancelled</th>
                <th className="text-end">Amount</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr><td colSpan={8} className="text-center text-muted py-4">No data for the selected filters.</td></tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i}>
                    <td className="fw-semibold">{r.label}</td>
                    <td className="text-end">{r.total}</td>
                    <td className="text-end">{r.pending}</td>
                    <td className="text-end text-success">{r.approved}</td>
                    <td className="text-end text-danger">{r.rejected}</td>
                    <td className="text-end">{r.returned}</td>
                    <td className="text-end">{r.cancelled}</td>
                    <td className="text-end">{Number(r.total_amount).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
            {rows.length > 0 && (
              <tfoot className="table-light fw-bold">
                <tr>
                  <td>Total</td>
                  <td className="text-end">{totals.total}</td>
                  <td className="text-end">{totals.pending}</td>
                  <td className="text-end">{totals.approved}</td>
                  <td className="text-end">{totals.rejected}</td>
                  <td className="text-end">—</td>
                  <td className="text-end">—</td>
                  <td className="text-end">{Number(totals.total_amount).toLocaleString()}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </>
  );
}

function DetailedView({ detailed }) {
  const rows = detailed?.rows || [];
  return (
    <div className="card border-0 shadow-sm">
      <div className="card-header bg-white fw-semibold">Detailed Requests ({detailed?.count ?? 0})</div>
      <div className="table-responsive">
        <table className="table table-hover mb-0 align-middle">
          <thead className="table-light">
            <tr>
              <th>Number</th>
              <th>Title</th>
              <th>Requester</th>
              <th>Type</th>
              <th>Department</th>
              <th>Status</th>
              <th className="text-end">Amount</th>
              <th>Created</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr><td colSpan={8} className="text-center text-muted py-4">No requests for the selected filters.</td></tr>
            ) : (
              rows.map((r, i) => (
                <tr key={i}>
                  <td className="fw-semibold">{r.request_number}</td>
                  <td>{r.title}</td>
                  <td>{r.requester}</td>
                  <td>{r.type}</td>
                  <td>{r.department || '—'}</td>
                  <td><RequestStatusBadge status={r.status} /></td>
                  <td className="text-end">{r.amount ? Number(r.amount).toLocaleString() : '—'}</td>
                  <td>{r.created_at ? new Date(r.created_at).toLocaleDateString() : ''}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
