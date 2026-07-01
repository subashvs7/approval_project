import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import notificationService from '../../services/notificationService';

function timeAgo(iso) {
  if (!iso) return '';
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return new Date(iso).toLocaleDateString();
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const [count, setCount] = useState(0);
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const loadCount = useCallback(() => {
    notificationService.unreadCount().then(setCount).catch(() => {});
  }, []);

  // Poll the unread count (no websockets on shared hosting).
  useEffect(() => {
    loadCount();
    const id = setInterval(loadCount, 60000);
    return () => clearInterval(id);
  }, [loadCount]);

  // Close on outside click.
  useEffect(() => {
    const onClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      const recent = await notificationService.recent().catch(() => []);
      setItems(recent);
    }
  };

  const openItem = async (n) => {
    setOpen(false);
    if (!n.is_read) {
      await notificationService.markRead(n.id).catch(() => {});
      loadCount();
    }
    navigate(n.link || '/notifications');
  };

  const markAll = async () => {
    await notificationService.markAllRead().catch(() => {});
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setCount(0);
  };

  return (
    <div className="position-relative me-2" ref={ref}>
      <button className="btn btn-link text-dark position-relative p-1" onClick={toggle} aria-label="Notifications">
        <i className="bi bi-bell fs-5" />
        {count > 0 && (
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger" style={{ fontSize: '0.6rem' }}>
            {count > 9 ? '9+' : count}
          </span>
        )}
      </button>

      {open && (
        <div
          className="card shadow border-0 position-absolute end-0 mt-2"
          style={{ width: 340, zIndex: 1050 }}
        >
          <div className="card-header bg-white d-flex justify-content-between align-items-center py-2">
            <span className="fw-semibold small">Notifications</span>
            {count > 0 && (
              <button className="btn btn-link btn-sm p-0 text-decoration-none" onClick={markAll}>
                Mark all read
              </button>
            )}
          </div>
          <div style={{ maxHeight: 360, overflowY: 'auto' }}>
            {items.length === 0 ? (
              <div className="text-center text-muted py-4 small">
                <i className="bi bi-bell-slash fs-4 d-block mb-1" />
                No notifications.
              </div>
            ) : (
              items.map((n) => (
                <button
                  key={n.id}
                  className={`dropdown-item d-flex align-items-start py-2 px-3 text-wrap ${n.is_read ? '' : 'bg-primary bg-opacity-10'}`}
                  onClick={() => openItem(n)}
                >
                  <i className={`bi ${n.is_read ? 'bi-circle text-muted' : 'bi-circle-fill text-primary'} me-2 mt-1`} style={{ fontSize: '0.5rem' }} />
                  <span className="flex-grow-1">
                    <span className="d-block small fw-semibold">{n.title}</span>
                    <span className="d-block text-muted" style={{ fontSize: '0.78rem' }}>
                      {n.body}
                    </span>
                    <span className="d-block text-muted" style={{ fontSize: '0.7rem' }}>
                      {timeAgo(n.created_at)}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
          <div className="card-footer bg-white text-center py-2">
            <button
              className="btn btn-link btn-sm text-decoration-none"
              onClick={() => {
                setOpen(false);
                navigate('/notifications');
              }}
            >
              View all
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
