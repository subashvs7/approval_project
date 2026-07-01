import { NavLink } from 'react-router-dom';
import { navigation } from '../../config/navigation';
import { APP_NAME } from '../../config/constants';
import useAuth from '../../hooks/useAuth';

export default function Sidebar({ open, onClose }) {
  const { hasPermission } = useAuth();

  return (
    <>
      {/* Mobile backdrop */}
      {open && <div className="aps-sidebar-backdrop d-lg-none" onClick={onClose} />}

      <aside className={`aps-sidebar ${open ? 'is-open' : ''}`}>
        <div className="aps-sidebar-brand">
          <i className="bi bi-check2-circle me-2" />
          <span className="fw-bold text-truncate">{APP_NAME}</span>
        </div>

        <nav className="aps-sidebar-nav">
          {navigation.map((group, gi) => {
            const visibleItems = group.items.filter((it) => hasPermission(it.permission));
            if (visibleItems.length === 0) return null;

            return (
              <div className="aps-nav-group" key={gi}>
                {group.section && <div className="aps-nav-section">{group.section}</div>}
                {visibleItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) => `aps-nav-link ${isActive ? 'active' : ''}`}
                    onClick={onClose}
                  >
                    <i className={`bi ${item.icon}`} />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
