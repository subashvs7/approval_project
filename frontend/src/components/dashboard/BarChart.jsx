/**
 * Dependency-free vertical bar chart (CSS only).
 * data: [{ label, count }]
 */
export default function BarChart({ data = [], color = '#2563eb', height = 160 }) {
  const max = Math.max(1, ...data.map((d) => d.count));

  if (data.length === 0) {
    return <div className="text-muted small text-center py-4">No data to display.</div>;
  }

  return (
    <div className="d-flex align-items-end justify-content-around gap-2" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="d-flex flex-column align-items-center flex-grow-1" style={{ minWidth: 0 }}>
          <span className="small fw-semibold mb-1">{d.count}</span>
          <div
            className="w-100 rounded-top"
            style={{
              height: `${(d.count / max) * (height - 40)}px`,
              minHeight: d.count > 0 ? 4 : 0,
              background: color,
              maxWidth: 48,
            }}
            title={`${d.label}: ${d.count}`}
          />
          <span className="text-muted text-truncate w-100 text-center mt-1" style={{ fontSize: '0.72rem' }}>
            {d.label}
          </span>
        </div>
      ))}
    </div>
  );
}
