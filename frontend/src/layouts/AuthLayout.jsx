import { Outlet } from 'react-router-dom';
import { APP_NAME } from '../config/constants';

export default function AuthLayout() {
  return (
    <div className="aps-auth">
      <div className="aps-auth-card">
        <div className="text-center mb-4">
          <div className="aps-auth-logo">
            <i className="bi bi-check2-circle" />
          </div>
          <h1 className="h4 fw-bold mt-3 mb-0">{APP_NAME}</h1>
          <p className="text-muted small">Enterprise Approval Management</p>
        </div>
        <Outlet />
      </div>
      <p className="text-center text-muted small mt-4">
        &copy; {new Date().getFullYear()} {APP_NAME}. All rights reserved.
      </p>
    </div>
  );
}
