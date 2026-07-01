import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import NotificationBell from './NotificationBell';

export default function Navbar({ onToggleSidebar }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const initials = (user?.name || '?')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className="aps-navbar">
      <button
        className="btn btn-link text-dark d-lg-none p-0 me-2"
        onClick={onToggleSidebar}
        aria-label="Toggle menu"
      >
        <i className="bi bi-list fs-3" />
      </button>

      <div className="flex-grow-1" />

      <NotificationBell />

      <div className="dropdown">
        <button
          className="btn btn-link text-decoration-none d-flex align-items-center gap-2 text-dark"
          onClick={() => setMenuOpen((o) => !o)}
          onBlur={() => setTimeout(() => setMenuOpen(false), 150)}
        >
          <span
            className="rounded-circle bg-primary text-white d-flex align-items-center justify-content-center fw-semibold"
            style={{ width: 36, height: 36 }}
          >
            {initials}
          </span>
          <span className="d-none d-sm-inline text-start">
            <span className="d-block fw-semibold lh-1">{user?.name}</span>
            <span className="d-block text-muted small">{user?.role?.name}</span>
          </span>
          <i className="bi bi-chevron-down small" />
        </button>

        <ul className={`dropdown-menu dropdown-menu-end mt-2 shadow ${menuOpen ? 'show' : ''}`}>
          <li>
            <Link className="dropdown-item" to="/profile">
              <i className="bi bi-person me-2" /> My Profile
            </Link>
          </li>
          <li>
            <Link className="dropdown-item" to="/change-password">
              <i className="bi bi-key me-2" /> Change Password
            </Link>
          </li>
          <li>
            <hr className="dropdown-divider" />
          </li>
          <li>
            <button className="dropdown-item text-danger" onMouseDown={handleLogout}>
              <i className="bi bi-box-arrow-right me-2" /> Logout
            </button>
          </li>
        </ul>
      </div>
    </header>
  );
}
