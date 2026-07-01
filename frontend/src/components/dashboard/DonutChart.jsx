/**
 * Dependency-free donut chart using a CSS conic-gradient.
 * data: [{ label, count }]
 */
const PALETTE = ['#2563eb', '#16a34a', '#dc2626', '#0891b2', '#d97706', '#475569'];

export default function DonutChart({ data = [], size = 160 }) {
  const total = data.reduce((sum, d) => sum + d.count, 0);

  if (total === 0) {
    return <div className="text-muted small text-center py-4">No data to display.</div>;
  }

  let acc = 0;
  const stops = data
    .map((d, i) => {
      const start = (acc / total) * 360;
      acc += d.count;
      const end = (acc / total) * 360;
      return `${PALETTE[i % PALETTE.length]} ${start}deg ${end}deg`;
    })
    .join(', ');

  return (
    <div className="d-flex align-items-center gap-3 flex-wrap justify-content-center">
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: `conic-gradient(${stops})`,
          position: 'relative',
        }}
      >
        <div
          className="bg-white d-flex flex-column align-items-center justify-content-center"
          style={{
            position: 'absolute',
            inset: '22%',
            borderRadius: '50%',
          }}
        >
          <span className="fw-bold fs-4">{total}</span>
          <span className="text-muted" style={{ fontSize: '0.7rem' }}>
            total
          </span>
        </div>
      </div>
      <ul className="list-unstyled mb-0 small">
        {data.map((d, i) => (
          <li key={i} className="d-flex align-items-center mb-1">
            <span
              className="d-inline-block rounded-circle me-2"
              style={{ width: 10, height: 10, background: PALETTE[i % PALETTE.length] }}
            />
            {d.label} <span className="text-muted ms-1">({d.count})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
