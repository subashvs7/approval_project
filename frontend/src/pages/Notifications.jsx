import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useCrud from '../hooks/useCrud';
import PageHeader from '../components/ui/PageHeader';
import Pagination from '../components/ui/Pagination';
import Spinner from '../components/ui/Spinner';
import Button from '../components/ui/Button';
import notificationService from '../services/notificationService';

function timeFmt(iso) {
  return iso ? new Date(iso).toLocaleString() : '';
}

export default function Notifications() {
  const navigate = useNavigate();
  const crud = useCrud(notificationService, { perPage: 15, initialFilters: { filter: '' } });
  const [filter, setFilter] = useState('all');

  const setTab = (tab) => {
    setFilter(tab);
    crud.setFilters({ filter: tab === 'unread' ? 'unread' : '' });
  };

  const open = async (n) => {
    if (!n.is_read) await notificationService.markRead(n.id).catch(() => {});
    navigate(n.link || '/notifications');
  };

  const markRead = async (n, e) => {
    e.stopPropagation();
    await notificationService.markRead(n.id).catch(() => {});
    crud.refetch();
  };

  const remove = async (n, e) => {
    e.stopPropagation();
    await notificationService.remove(n.id).catch(() => {});
    crud.refetch();
  };

  const markAll = async () => {
    await notificationService.markAllRead().catch(() => {});
    crud.refetch();
  };

  return (
    <div>
      <PageHeader title="Notifications" subtitle="Your alerts and updates">
        <Button variant="outline-primary" icon="bi-check2-all" onClick={markAll}>
          Mark all read
        </Button>
      </PageHeader>

      <ul className="nav nav-pills mb-3">
        <li className="nav-item">
          <button className={`nav-link ${filter === 'all' ? 'active' : ''}`} onClick={() => setTab('all')}>
            All
          </button>
        </li>
        <li className="nav-item">
          <button className={`nav-link ${filter === 'unread' ? 'active' : ''}`} onClick={() => setTab('unread')}>
            Unread
          </button>
        </li>
      </ul>

      <div className="card border-0 shadow-sm">
        {crud.loading ? (
          <div className="py-5">
            <Spinner label="Loading..." />
          </div>
        ) : crud.rows.length === 0 ? (
          <div className="text-center text-muted py-5">
            <i className="bi bi-bell-slash fs-1 d-block mb-2" />
            No notifications.
          </div>
        ) : (
          <div className="list-group list-group-flush">
            {crud.rows.map((n) => (
              <div
                key={n.id}
                role="button"
                onClick={() => open(n)}
                className={`list-group-item list-group-item-action d-flex align-items-start ${n.is_read ? '' : 'bg-primary bg-opacity-10'}`}
              >
                <i
                  className={`bi ${n.is_read ? 'bi-bell text-muted' : 'bi-bell-fill text-primary'} fs-5 me-3 mt-1`}
                />
                <div className="flex-grow-1">
                  <div className="fw-semibold">{n.title}</div>
                  <div className="text-muted small">{n.body}</div>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                    {timeFmt(n.created_at)}
                  </div>
                </div>
                <div className="text-nowrap ms-2">
                  {!n.is_read && (
                    <button className="btn btn-sm btn-light me-1" title="Mark read" onClick={(e) => markRead(n, e)}>
                      <i className="bi bi-check2" />
                    </button>
                  )}
                  <button className="btn btn-sm btn-light text-danger" title="Remove" onClick={(e) => remove(n, e)}>
                    <i className="bi bi-trash" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        <Pagination meta={crud.pagination} onPageChange={crud.setPage} />
      </div>
    </div>
  );
}
