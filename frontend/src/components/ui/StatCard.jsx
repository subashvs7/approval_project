/**
 * Dashboard statistic card.
 */
export default function StatCard({ title, value, icon, variant = 'primary', subtitle }) {
  return (
    <div className="card border-0 shadow-sm h-100">
      <div className="card-body d-flex align-items-center">
        <div
          className={`rounded-3 d-flex align-items-center justify-content-center bg-${variant} bg-opacity-10 text-${variant}`}
          style={{ width: 56, height: 56 }}
        >
          <i className={`bi ${icon} fs-3`} />
        </div>
        <div className="ms-3">
          <div className="text-muted small text-uppercase fw-semibold">{title}</div>
          <div className="fs-4 fw-bold">{value}</div>
          {subtitle && <div className="text-muted small">{subtitle}</div>}
        </div>
      </div>
    </div>
  );
}
