const MAP = {
  draft: { cls: 'text-bg-secondary', icon: 'bi-pencil', label: 'Draft' },
  pending: { cls: 'text-bg-warning', icon: 'bi-hourglass-split', label: 'Pending' },
  approved: { cls: 'text-bg-success', icon: 'bi-check-circle', label: 'Approved' },
  rejected: { cls: 'text-bg-danger', icon: 'bi-x-circle', label: 'Rejected' },
  returned: { cls: 'text-bg-info', icon: 'bi-arrow-return-left', label: 'Returned' },
  cancelled: { cls: 'text-bg-dark', icon: 'bi-slash-circle', label: 'Cancelled' },
};

export default function RequestStatusBadge({ status }) {
  const s = MAP[status] || { cls: 'text-bg-light', icon: 'bi-question', label: status };
  return (
    <span className={`badge ${s.cls}`}>
      <i className={`bi ${s.icon} me-1`} />
      {s.label}
    </span>
  );
}
