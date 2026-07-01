import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import Spinner from '../components/ui/Spinner';

/**
 * Guards authenticated areas. Optionally enforces a permission or role.
 * Usage:
 *   <ProtectedRoute permission="employees.view" />
 *   <ProtectedRoute role={['hr','manager']} />
 */
export default function ProtectedRoute({ permission, role }) {
  const { isAuthenticated, loading, hasPermission, hasRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return <Spinner fullPage label="Loading..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (permission && !hasPermission(permission)) {
    return <Navigate to="/forbidden" replace />;
  }

  if (role && !hasRole(role)) {
    return <Navigate to="/forbidden" replace />;
  }

  return <Outlet />;
}
