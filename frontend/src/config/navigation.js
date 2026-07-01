/**
 * Sidebar navigation, driven entirely by permissions. Each item is shown
 * only when the user holds the listed permission (super-admin sees all).
 * Modules scheduled for later phases point at a placeholder route until
 * their screens are built; the structure here is the single source of truth.
 */
export const navigation = [
  {
    section: null,
    items: [{ label: 'Dashboard', to: '/dashboard', icon: 'bi-speedometer2', permission: 'dashboard.view' }],
  },
  {
    section: 'Organisation',
    items: [
      { label: 'Companies', to: '/companies', icon: 'bi-building', permission: 'companies.view' },
      { label: 'Branches', to: '/branches', icon: 'bi-diagram-3', permission: 'branches.view' },
      { label: 'Departments', to: '/departments', icon: 'bi-grid-3x3-gap', permission: 'departments.view' },
      { label: 'Designations', to: '/designations', icon: 'bi-person-badge', permission: 'designations.view' },
      { label: 'Employees', to: '/employees', icon: 'bi-people', permission: 'employees.view' },
    ],
  },
  {
    section: 'Access Control',
    items: [
      { label: 'Roles', to: '/roles', icon: 'bi-shield-lock', permission: 'roles.view' },
      { label: 'Permissions', to: '/permissions', icon: 'bi-key', permission: 'permissions.view' },
    ],
  },
  {
    section: 'Approvals',
    items: [
      { label: 'Approval Categories', to: '/approval-categories', icon: 'bi-tags', permission: 'approval-types.view' },
      { label: 'Approval Types', to: '/approval-types', icon: 'bi-list-check', permission: 'approval-types.view' },
      { label: 'Workflows', to: '/workflows', icon: 'bi-diagram-2', permission: 'workflows.view' },
      { label: 'My Requests', to: '/requests', icon: 'bi-file-earmark-text', permission: 'requests.view' },
      { label: 'Pending Approvals', to: '/approvals', icon: 'bi-check2-square', permission: 'approvals.view' },
    ],
  },
  {
    section: 'Insights',
    items: [
      { label: 'Reports', to: '/reports', icon: 'bi-bar-chart', permission: 'reports.view' },
      { label: 'Notifications', to: '/notifications', icon: 'bi-bell', permission: 'notifications.view' },
      { label: 'Notification Templates', to: '/notification-templates', icon: 'bi-envelope-paper', permission: 'settings.view' },
      { label: 'Settings', to: '/settings', icon: 'bi-gear', permission: 'settings.view' },
    ],
  },
];
