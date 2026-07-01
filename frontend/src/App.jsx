import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { AuthProvider } from './context/AuthContext';

import PublicRoute from './routes/PublicRoute';
import ProtectedRoute from './routes/ProtectedRoute';
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';

import Login from './pages/auth/Login';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import ChangePassword from './pages/ChangePassword';
import Forbidden from './pages/errors/Forbidden';
import NotFound from './pages/errors/NotFound';

import Companies from './pages/masters/Companies';
import Branches from './pages/masters/Branches';
import Departments from './pages/masters/Departments';
import Designations from './pages/masters/Designations';
import Employees from './pages/masters/Employees';
import ApprovalCategories from './pages/masters/ApprovalCategories';
import ApprovalTypes from './pages/masters/ApprovalTypes';
import Workflows from './pages/masters/Workflows';
import MyRequests from './pages/requests/MyRequests';
import Approvals from './pages/requests/Approvals';
import Notifications from './pages/Notifications';
import NotificationTemplates from './pages/masters/NotificationTemplates';
import Reports from './pages/Reports';
import Roles from './pages/masters/Roles';
import Permissions from './pages/masters/Permissions';
import Settings from './pages/Settings';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Guest-only routes */}
          <Route element={<PublicRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
            </Route>
          </Route>

          {/* Authenticated routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<DashboardLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/change-password" element={<ChangePassword />} />
              <Route path="/forbidden" element={<Forbidden />} />

              {/* Phase 2 — Organisation masters */}
              <Route element={<ProtectedRoute permission="companies.view" />}>
                <Route path="/companies" element={<Companies />} />
              </Route>
              <Route element={<ProtectedRoute permission="branches.view" />}>
                <Route path="/branches" element={<Branches />} />
              </Route>
              <Route element={<ProtectedRoute permission="departments.view" />}>
                <Route path="/departments" element={<Departments />} />
              </Route>
              <Route element={<ProtectedRoute permission="designations.view" />}>
                <Route path="/designations" element={<Designations />} />
              </Route>
              <Route element={<ProtectedRoute permission="employees.view" />}>
                <Route path="/employees" element={<Employees />} />
              </Route>

              {/* Phase 3 — Dynamic approval configuration */}
              <Route element={<ProtectedRoute permission="approval-types.view" />}>
                <Route path="/approval-categories" element={<ApprovalCategories />} />
                <Route path="/approval-types" element={<ApprovalTypes />} />
              </Route>
              <Route element={<ProtectedRoute permission="workflows.view" />}>
                <Route path="/workflows" element={<Workflows />} />
              </Route>

              {/* Phase 4 — Requests + approvals */}
              <Route element={<ProtectedRoute permission="requests.view" />}>
                <Route path="/requests" element={<MyRequests />} />
              </Route>
              <Route element={<ProtectedRoute permission="approvals.view" />}>
                <Route path="/approvals" element={<Approvals />} />
              </Route>

              {/* Phase 6 — Notifications */}
              <Route element={<ProtectedRoute permission="notifications.view" />}>
                <Route path="/notifications" element={<Notifications />} />
              </Route>
              <Route element={<ProtectedRoute permission="settings.view" />}>
                <Route path="/notification-templates" element={<NotificationTemplates />} />
              </Route>

              {/* Phase 7 — Reports */}
              <Route element={<ProtectedRoute permission="reports.view" />}>
                <Route path="/reports" element={<Reports />} />
              </Route>

              {/* Phase 8 — Access control */}
              <Route element={<ProtectedRoute permission="roles.view" />}>
                <Route path="/roles" element={<Roles />} />
              </Route>
              <Route element={<ProtectedRoute permission="permissions.view" />}>
                <Route path="/permissions" element={<Permissions />} />
              </Route>

              {/* Phase 9 — System settings */}
              <Route element={<ProtectedRoute permission="settings.view" />}>
                <Route path="/settings" element={<Settings />} />
              </Route>
            </Route>
          </Route>

          {/* Redirects & fallback */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<NotFound />} />
        </Routes>

        <ToastContainer position="top-right" autoClose={3500} newestOnTop theme="colored" />
      </BrowserRouter>
    </AuthProvider>
  );
}
