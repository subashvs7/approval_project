const STEP_ICON = {
  approved: { icon: 'bi-check-circle-fill', color: 'text-success' },
  rejected: { icon: 'bi-x-circle-fill', color: 'text-danger' },
  returned: { icon: 'bi-arrow-return-left', color: 'text-info' },
  skipped: { icon: 'bi-dash-circle', color: 'text-muted' },
  pending: { icon: 'bi-circle', color: 'text-warning' },
};

const APPROVER_TYPE_LABEL = {
  reporting_manager: 'Reporting Manager',
  escalate_by_limit: 'Escalated by Limit',
  role: 'Role',
  designation: 'Designation',
  user: 'Specific User',
};

function fmt(dt) {
  if (!dt) return '';
  return new Date(dt).toLocaleString();
}

/**
 * Shows the approval chain (steps with status) and the activity log timeline.
 */
export default function RequestTimeline({ request, currentStep }) {
  const approvals = request.approvals || [];
  const logs = request.activity_logs || [];

  return (
    <div className="row g-4">
      <div className="col-md-6">
        <h6 className="fw-bold text-uppercase text-muted small mb-3">Approval Chain</h6>
        <ul className="list-unstyled mb-0">
          {approvals.map((a) => {
            const meta = STEP_ICON[a.approval_status] || STEP_ICON.pending;
            const isCurrent = a.step_order === currentStep && a.approval_status === 'pending';
            return (
              <li key={a.id} className={`d-flex mb-3 ${isCurrent ? 'fw-semibold' : ''}`}>
                <i className={`bi ${meta.icon} ${meta.color} fs-5 me-2`} />
                <div>
                  <div>
                    {a.step_order}. {a.step_name}
                    {isCurrent && <span className="badge text-bg-warning ms-2">Current</span>}
                  </div>
                  <div className="text-muted small">
                    {APPROVER_TYPE_LABEL[a.approver_type]}
                    {a.assigned_to ? ` · ${a.assigned_to.name}` : ''}
                  </div>
                  {a.remarks && <div className="text-muted small fst-italic">“{a.remarks}”</div>}
                  {a.acted_at && (
                    <div className="text-muted small">
                      {a.approval_status} · {fmt(a.acted_at)}
                      {a.actor ? ` · ${a.actor.name}` : ''}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
          {approvals.length === 0 && <li className="text-muted small">Not submitted yet.</li>}
        </ul>
      </div>

      <div className="col-md-6">
        <h6 className="fw-bold text-uppercase text-muted small mb-3">Activity</h6>
        <ul className="list-unstyled mb-0">
          {logs.map((l) => (
            <li key={l.id} className="d-flex mb-3">
              <i className="bi bi-dot fs-4 text-primary me-1" />
              <div>
                <div className="small">
                  <span className="text-capitalize fw-semibold">{l.action}</span>
                  {l.user ? ` by ${l.user.name}` : ''}
                </div>
                {l.remarks && <div className="text-muted small">{l.remarks}</div>}
                <div className="text-muted small">{fmt(l.created_at)}</div>
              </div>
            </li>
          ))}
          {logs.length === 0 && <li className="text-muted small">No activity yet.</li>}
        </ul>
      </div>
    </div>
  );
}
