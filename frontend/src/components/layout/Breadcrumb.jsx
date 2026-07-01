import { Link, useLocation } from 'react-router-dom';

const LABELS = {
  dashboard: 'Dashboard',
  profile: 'My Profile',
  'change-password': 'Change Password',
  companies: 'Companies',
  branches: 'Branches',
  departments: 'Departments',
  designations: 'Designations',
  employees: 'Employees',
  roles: 'Roles',
  permissions: 'Permissions',
  'approval-types': 'Approval Types',
  workflows: 'Workflows',
  requests: 'My Requests',
  approvals: 'Pending Approvals',
  reports: 'Reports',
  notifications: 'Notifications',
  settings: 'Settings',
};

const humanize = (segment) =>
  LABELS[segment] ||
  segment.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function Breadcrumb() {
  const { pathname } = useLocation();
  const segments = pathname.split('/').filter(Boolean);

  return (
    <nav aria-label="breadcrumb" className="aps-breadcrumb">
      <ol className="breadcrumb mb-0">
        <li className="breadcrumb-item">
          <Link to="/dashboard">
            <i className="bi bi-house-door" />
          </Link>
        </li>
        {segments.map((seg, idx) => {
          const to = '/' + segments.slice(0, idx + 1).join('/');
          const isLast = idx === segments.length - 1;
          return (
            <li
              key={to}
              className={`breadcrumb-item ${isLast ? 'active' : ''}`}
              aria-current={isLast ? 'page' : undefined}
            >
              {isLast ? humanize(seg) : <Link to={to}>{humanize(seg)}</Link>}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
