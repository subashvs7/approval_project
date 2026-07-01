import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import dashboardService from '../services/dashboardService';
import StatCard from '../components/ui/StatCard';
import Spinner from '../components/ui/Spinner';
import BarChart from '../components/dashboard/BarChart';
import DonutChart from '../components/dashboard/DonutChart';
import RequestStatusBadge from '../components/requests/RequestStatusBadge';

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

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

  if (loading) return <Spinner fullPage label="Loading dashboard..." />;
  if (!data) return null;

  const isGlobal = data.scope === 'global';
  const my = data.my.by_status;

  // Compose the headline cards based on scope.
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

  return (
    <div>
      <div className="mb-4">
        <h1 className="h4 fw-bold mb-1">Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
        <p className="text-muted mb-0">
          {isGlobal ? 'Organisation overview' : 'Your workspace overview'} · {data.role}
        </p>
      </div>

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
                <Link to="/approvals" className="small text-decoration-none">
                  View all
                </Link>
              </div>
              <div className="list-group list-group-flush">
                {data.approvals.items.length === 0 ? (
                  <div className="text-center text-muted py-4">
                    <i className="bi bi-check2-all fs-3 d-block mb-2" />
                    Nothing awaiting you.
                  </div>
                ) : (
                  data.approvals.items.map((it) => (
                    <Link
                      key={it.id}
                      to="/approvals"
                      className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                    >
                      <span>
                        <span className="fw-semibold">{it.request_number}</span> · {it.title}
                        <span className="d-block text-muted small">
                          {it.requester} · {it.type}
                          {it.amount ? ` · ${it.amount}` : ''}
                        </span>
                      </span>
                      <i className="bi bi-chevron-right text-muted" />
                    </Link>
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
              <Link to="/requests" className="small text-decoration-none">
                View all
              </Link>
            </div>
            <div className="list-group list-group-flush">
              {data.my.recent.length === 0 ? (
                <div className="text-center text-muted py-4">
                  <i className="bi bi-inbox fs-3 d-block mb-2" />
                  No requests yet.
                </div>
              ) : (
                data.my.recent.map((r) => (
                  <Link
                    key={r.id}
                    to="/requests"
                    className="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
                  >
                    <span>
                      <span className="fw-semibold">{r.request_number}</span> · {r.title}
                      <span className="d-block text-muted small">{r.type}</span>
                    </span>
                    <RequestStatusBadge status={r.status} />
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
