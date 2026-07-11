import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { AuthProvider } from './context/AuthContext';

import PublicRoute from './routes/PublicRoute';
import ProtectedRoute from './routes/ProtectedRoute';
import AuthLayout from './layouts/AuthLayout';
import DashboardLayout from './layouts/DashboardLayout';
import Spinner from './components/ui/Spinner';

// Route-level code splitting: each page ships in its own chunk and is only
// downloaded when first visited, keeping the initial bundle small and the app
// shell fast to load.
const Login = lazy(() => import('./pages/auth/Login'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Profile = lazy(() => import('./pages/Profile'));
const ChangePassword = lazy(() => import('./pages/ChangePassword'));
const Forbidden = lazy(() => import('./pages/errors/Forbidden'));
const NotFound = lazy(() => import('./pages/errors/NotFound'));

const Companies = lazy(() => import('./pages/masters/Companies'));
const Branches = lazy(() => import('./pages/masters/Branches'));
const Departments = lazy(() => import('./pages/masters/Departments'));
const Designations = lazy(() => import('./pages/masters/Designations'));
const DesignationHierarchy = lazy(() => import('./pages/masters/DesignationHierarchy'));
const Employees = lazy(() => import('./pages/masters/Employees'));
const ApprovalCategories = lazy(() => import('./pages/masters/ApprovalCategories'));
const ApprovalTypes = lazy(() => import('./pages/masters/ApprovalTypes'));
const Workflows = lazy(() => import('./pages/masters/Workflows'));
const MyRequests = lazy(() => import('./pages/requests/MyRequests'));
const Approvals = lazy(() => import('./pages/requests/Approvals'));
const Notifications = lazy(() => import('./pages/Notifications'));
const NotificationTemplates = lazy(() => import('./pages/masters/NotificationTemplates'));
const Reports = lazy(() => import('./pages/Reports'));
const Roles = lazy(() => import('./pages/masters/Roles'));
const Permissions = lazy(() => import('./pages/masters/Permissions'));
const Settings = lazy(() => import('./pages/Settings'));

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Suspense fallback={<Spinner fullPage label="Loading…" />}>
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
                <Route path="/designations/hierarchy" element={<DesignationHierarchy />} />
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
        </Suspense>

        <ToastContainer position="top-right" autoClose={3500} newestOnTop theme="colored" />
      </BrowserRouter>
    </AuthProvider>
  );
}
