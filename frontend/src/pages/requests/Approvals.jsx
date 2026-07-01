import { useState } from 'react';
import useCrud from '../../hooks/useCrud';
import PageHeader from '../../components/ui/PageHeader';
import SearchInput from '../../components/ui/SearchInput';
import DataTable from '../../components/ui/DataTable';
import Pagination from '../../components/ui/Pagination';
import RequestStatusBadge from '../../components/requests/RequestStatusBadge';
import RequestDetailModal from '../../components/requests/RequestDetailModal';
import approvalService from '../../services/approvalService';

// Two distinct services so the tabs stay simple and reuse the same hook.
const pendingService = { list: (params) => approvalService.pending(params) };
const historyService = { list: (params) => approvalService.history(params) };

export default function Approvals({ isEmbedded = false }) {
  const [tab, setTab] = useState('pending');
  const [detailId, setDetailId] = useState(null);

  const pending = useCrud(pendingService, { initialSort: { by: 'submitted_at', dir: 'desc' } });
  const history = useCrud(historyService, { initialSort: { by: 'submitted_at', dir: 'desc' } });
  const crud = tab === 'pending' ? pending : history;

  const refetchAll = () => {
    pending.refetch();
    history.refetch();
  };

  const columns = [
    { key: 'request_number', label: 'Number', sortable: true, render: (r) => <span className="fw-semibold">{r.request_number}</span> },
    { key: 'title', label: 'Title', sortable: true },
    { key: 'requester', label: 'Requester', render: (r) => r.requester?.name || '—' },
    { key: 'approval_type', label: 'Type', render: (r) => r.approval_type?.name || '—' },
    { key: 'amount', label: 'Amount', render: (r) => (r.amount ? r.amount : '—') },
    { key: 'request_status', label: 'Status', render: (r) => <RequestStatusBadge status={r.request_status} /> },
  ];

  const actions = (row) => (
    <button className="btn btn-sm btn-primary" onClick={() => setDetailId(row.id)}>
      <i className="bi bi-eye me-1" />
      {tab === 'pending' ? 'Review' : 'View'}
    </button>
  );

  return (
    <div>
      {!isEmbedded && <PageHeader title="Approvals" subtitle="Review and act on requests awaiting you" />}

      <ul className="nav nav-pills mb-3">
        <li className="nav-item">
          <button className={`nav-link ${tab === 'pending' ? 'active' : ''}`} onClick={() => setTab('pending')}>
            <i className="bi bi-hourglass-split me-1" /> Pending
            {pending.pagination?.total > 0 && (
              <span className="badge text-bg-light ms-2">{pending.pagination.total}</span>
            )}
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${tab === 'history' ? 'active' : ''}`} onClick={() => setTab('history')}>
            <i className="bi bi-clock-history me-1" /> History
          </button>
        </li>
      </ul>

      <div className={`card border-0 ${isEmbedded ? '' : 'shadow-sm'}`}>
        <div className="card-body border-bottom">
          <SearchInput onSearch={crud.setSearch} placeholder="Search by title or number..." />
        </div>
        <DataTable
          columns={columns}
          rows={crud.rows}
          loading={crud.loading}
          sort={crud.sort}
          onSort={crud.toggleSort}
          actions={actions}
          emptyText={tab === 'pending' ? 'Nothing awaiting your approval.' : 'You have not acted on any requests yet.'}
        />
        <Pagination meta={crud.pagination} onPageChange={crud.setPage} />
      </div>

      <RequestDetailModal
        open={Boolean(detailId)}
        requestId={detailId}
        mode="approver"
        onClose={() => setDetailId(null)}
        onChanged={refetchAll}
      />
    </div>
  );
}
