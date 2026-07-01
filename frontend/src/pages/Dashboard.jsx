import { useEffect, useState } from 'react';
import useAuth from '../hooks/useAuth';
import dashboardService from '../services/dashboardService';
import StatCard from '../components/ui/StatCard';
import Spinner from '../components/ui/Spinner';
import BarChart from '../components/dashboard/BarChart';
import DonutChart from '../components/dashboard/DonutChart';
import RequestStatusBadge from '../components/requests/RequestStatusBadge';

// Import embedded components
import MyRequests from './requests/MyRequests';
import Approvals from './requests/Approvals';

import Companies from './masters/Companies';
import Branches from './masters/Branches';
import Departments from './masters/Departments';
import Designations from './masters/Designations';
import Employees from './masters/Employees';

import ApprovalCategories from './masters/ApprovalCategories';
import ApprovalTypes from './masters/ApprovalTypes';
import Workflows from './masters/Workflows';
import Roles from './masters/Roles';
import NotificationTemplates from './masters/NotificationTemplates';
import Permissions from './masters/Permissions';

export default function Dashboard() {
  const { user, hasPermission } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Top level tabs
  const [activeTab, setActiveTab] = useState('overview');

  // Sub-tabs for Masters
  const [activeMasterTab, setActiveMasterTab] = useState('companies');
  
  // Sub-tabs for System Config
  const [activeConfigTab, setActiveConfigTab] = useState('approval-categories');

  useEffect(() => {
    let active = true;
    dashboardService
      .get()
      .then((d) => active && setData(d))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <Spinner fullPage label="Loading workspace..." />;
  if (!data) return null;

  const isGlobal = data.scope === 'global';
  const my = data.my.by_status;

  const cards = isGlobal
    ? [
        { title: 'Employees', value: data.global.total_employees, icon: 'bi-people', variant: 'primary' },
        { title: 'Total Requests', value: data.global.total_requests, icon: 'bi-file-earmark-text', variant: 'info' },
        { title: 'Pending', value: data.global.pending_requests, icon: 'bi-hourglass-split', variant: 'warning' },
        { title: 'Approved', value: data.global.approved_requests, icon: 'bi-check-circle', variant: 'success' },
      ]
    : [
        { title: 'My Requests', value: my.total, icon: 'bi-file-earmark-text', variant: 'primary' },
        { title: 'Pending', value: my.pending, icon: 'bi-hourglass-split', variant: 'warning' },
        { title: 'Approved', value: my.approved, icon: 'bi-check-circle', variant: 'success' },
        { title: 'Drafts', value: my.draft, icon: 'bi-pencil-square', variant: 'secondary' },
      ];

  if (data.approvals) {
    cards.push({
      title: 'Awaiting Me',
      value: data.approvals.count,
      icon: 'bi-inbox',
      variant: 'danger',
      subtitle: 'pending approvals',
    });
  }

  // Define Masters configuration
  const masterModules = [
    { id: 'companies', label: 'Companies', component: Companies, permission: 'companies.view' },
    { id: 'branches', label: 'Branches', component: Branches, permission: 'branches.view' },
    { id: 'departments', label: 'Departments', component: Departments, permission: 'departments.view' },
    { id: 'designations', label: 'Designations', component: Designations, permission: 'designations.view' },
    { id: 'employees', label: 'Employees', component: Employees, permission: 'employees.view' },
  ].filter((m) => hasPermission(m.permission));

  // Define System Config configuration
  const configModules = [
    { id: 'approval-categories', label: 'Approval Categories', component: ApprovalCategories, permission: 'approval-types.view' },
    { id: 'approval-types', label: 'Approval Types', component: ApprovalTypes, permission: 'approval-types.view' },
    { id: 'workflows', label: 'Workflows', component: Workflows, permission: 'workflows.view' },
    { id: 'roles', label: 'Roles', component: Roles, permission: 'roles.view' },
    { id: 'permissions', label: 'Permissions', component: Permissions, permission: 'permissions.view' },
    { id: 'notification-templates', label: 'Notification Templates', component: NotificationTemplates, permission: 'settings.view' },
  ].filter((m) => hasPermission(m.permission));

  // Ensure default sub-tabs are valid if user lacks permission to the initial default
  if (masterModules.length > 0 && !masterModules.find((m) => m.id === activeMasterTab)) {
    setActiveMasterTab(masterModules[0].id);
  }
  if (configModules.length > 0 && !configModules.find((m) => m.id === activeConfigTab)) {
    setActiveConfigTab(configModules[0].id);
  }

  return (
    <div>
      <div className="mb-4">
        <h1 className="h4 fw-bold mb-1">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-muted mb-0">
          {isGlobal ? 'Organisation overview' : 'Your workspace overview'} · {data.role}
        </p>
      </div>

      <ul className="nav nav-tabs mb-4">
        <li className="nav-item">
          <button className={`nav-link ${activeTab === 'overview' ? 'active fw-bold' : 'text-muted'}`} onClick={() => setActiveTab('overview')}>
            <i className="bi bi-grid me-2" /> Overview
          </button>
        </li>
        {hasPermission('requests.view') && (
          <li className="nav-item">
            <button className={`nav-link ${activeTab === 'requests' ? 'active fw-bold' : 'text-muted'}`} onClick={() => setActiveTab('requests')}>
              <i className="bi bi-file-earmark-text me-2" /> My Requests
            </button>
          </li>
        )}
        {hasPermission('approvals.view') && (
          <li className="nav-item">
            <button className={`nav-link ${activeTab === 'approvals' ? 'active fw-bold' : 'text-muted'}`} onClick={() => setActiveTab('approvals')}>
              <i className="bi bi-check2-square me-2" /> Pending Approvals
            </button>
          </li>
        )}
        {masterModules.length > 0 && (
          <li className="nav-item">
            <button className={`nav-link ${activeTab === 'masters' ? 'active fw-bold' : 'text-muted'}`} onClick={() => setActiveTab('masters')}>
              <i className="bi bi-building me-2" /> Organisation Masters
            </button>
          </li>
        )}
        {configModules.length > 0 && (
          <li className="nav-item">
            <button className={`nav-link ${activeTab === 'config' ? 'active fw-bold' : 'text-muted'}`} onClick={() => setActiveTab('config')}>
              <i className="bi bi-gear me-2" /> System Config
            </button>
          </li>
        )}
      </ul>

      <div className="tab-content">
        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div>
            <div className="row g-3 mb-4">
              {cards.map((c, i) => (
                <div key={i} className="col-12 col-sm-6 col-xl">
                  <StatCard {...c} />
                </div>
              ))}
            </div>

            <div className="row g-3 mb-4">
              <div className="col-lg-8">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-header bg-white fw-semibold">Requests — last 6 months</div>
                  <div className="card-body">
                    <BarChart data={data.charts.by_month} color="#2563eb" />
                  </div>
                </div>
              </div>
              <div className="col-lg-4">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-header bg-white fw-semibold">By Status</div>
                  <div className="card-body d-flex align-items-center justify-content-center">
                    <DonutChart data={data.charts.by_status} />
                  </div>
                </div>
              </div>
            </div>

            <div className="row g-3">
              {data.approvals && (
                <div className="col-lg-6">
                  <div className="card border-0 shadow-sm h-100">
                    <div className="card-header bg-white d-flex justify-content-between align-items-center">
                      <span className="fw-semibold">Pending Approvals</span>
                      <button onClick={() => setActiveTab('approvals')} className="btn btn-link btn-sm text-decoration-none p-0">
                        View all
                      </button>
                    </div>
                    <div className="list-group list-group-flush">
                      {data.approvals.items.length === 0 ? (
                        <div className="text-center text-muted py-4">
                          <i className="bi bi-check2-all fs-3 d-block mb-2" />
                          Nothing awaiting you.
                        </div>
                      ) : (
                        data.approvals.items.map((it) => (
                          <button
                            key={it.id}
                            onClick={() => setActiveTab('approvals')}
                            className="list-group-item list-group-item-action d-flex justify-content-between align-items-center text-start border-0 border-bottom"
                          >
                            <span>
                              <span className="fw-semibold">{it.request_number}</span> · {it.title}
                              <span className="d-block text-muted small">
                                {it.requester} · {it.type}
                                {it.amount ? ` · ${it.amount}` : ''}
                              </span>
                            </span>
                            <i className="bi bi-chevron-right text-muted" />
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className={data.approvals ? 'col-lg-6' : 'col-12'}>
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-header bg-white d-flex justify-content-between align-items-center">
                    <span className="fw-semibold">My Recent Requests</span>
                    <button onClick={() => setActiveTab('requests')} className="btn btn-link btn-sm text-decoration-none p-0">
                      View all
                    </button>
                  </div>
                  <div className="list-group list-group-flush">
                    {data.my.recent.length === 0 ? (
                      <div className="text-center text-muted py-4">
                        <i className="bi bi-inbox fs-3 d-block mb-2" />
                        No requests yet.
                      </div>
                    ) : (
                      data.my.recent.map((r) => (
                        <button
                          key={r.id}
                          onClick={() => setActiveTab('requests')}
                          className="list-group-item list-group-item-action d-flex justify-content-between align-items-center text-start border-0 border-bottom"
                        >
                          <span>
                            <span className="fw-semibold">{r.request_number}</span> · {r.title}
                            <span className="d-block text-muted small">{r.type}</span>
                          </span>
                          <RequestStatusBadge status={r.status} />
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* REQUESTS TAB */}
        {activeTab === 'requests' && hasPermission('requests.view') && (
          <MyRequests isEmbedded={true} />
        )}

        {/* APPROVALS TAB */}
        {activeTab === 'approvals' && hasPermission('approvals.view') && (
          <Approvals isEmbedded={true} />
        )}

        {/* MASTERS TAB */}
        {activeTab === 'masters' && masterModules.length > 0 && (
          <div className="row g-4">
            <div className="col-md-3">
              <div className="nav flex-column nav-pills bg-white rounded shadow-sm p-2">
                {masterModules.map((m) => (
                  <button
                    key={m.id}
                    className={`nav-link text-start mb-1 ${activeMasterTab === m.id ? 'active' : 'text-dark'}`}
                    onClick={() => setActiveMasterTab(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-md-9">
              {masterModules.map((m) => (
                <div key={m.id} style={{ display: activeMasterTab === m.id ? 'block' : 'none' }}>
                  <div className="card border-0 shadow-sm">
                    <div className="card-header bg-white fw-bold">
                      {m.label}
                    </div>
                    <div className="card-body p-0">
                      <m.component isEmbedded={true} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CONFIG TAB */}
        {activeTab === 'config' && configModules.length > 0 && (
          <div className="row g-4">
            <div className="col-md-3">
              <div className="nav flex-column nav-pills bg-white rounded shadow-sm p-2">
                {configModules.map((m) => (
                  <button
                    key={m.id}
                    className={`nav-link text-start mb-1 ${activeConfigTab === m.id ? 'active' : 'text-dark'}`}
                    onClick={() => setActiveConfigTab(m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="col-md-9">
              {configModules.map((m) => (
                <div key={m.id} style={{ display: activeConfigTab === m.id ? 'block' : 'none' }}>
                  <div className="card border-0 shadow-sm">
                    <div className="card-header bg-white fw-bold">
                      {m.label}
                    </div>
                    <div className="card-body p-0">
                      <m.component isEmbedded={true} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
