/**
 * Pagination footer driven by the API pagination meta.
 * meta: { current_page, last_page, from, to, total }
 */
export default function Pagination({ meta, onPageChange }) {
  if (!meta || meta.total === 0) return null;

  const { current_page: current, last_page: last, from, to, total } = meta;

  // Build a compact window of page numbers around the current page.
  const pages = [];
  const start = Math.max(1, current - 2);
  const end = Math.min(last, current + 2);
  for (let p = start; p <= end; p += 1) pages.push(p);

  const go = (p) => {
    if (p >= 1 && p <= last && p !== current) onPageChange(p);
  };

  return (
    <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 px-3 py-3 border-top">
      <span className="text-muted small">
        Showing <strong>{from || 0}</strong>–<strong>{to || 0}</strong> of <strong>{total}</strong>
      </span>

      <nav>
        <ul className="pagination pagination-sm mb-0">
          <li className={`page-item ${current === 1 ? 'disabled' : ''}`}>
            <button className="page-link" onClick={() => go(current - 1)}>
              <i className="bi bi-chevron-left" />
            </button>
          </li>
          {start > 1 && (
            <li className="page-item">
              <button className="page-link" onClick={() => go(1)}>
                1
              </button>
            </li>
          )}
          {start > 2 && <li className="page-item disabled"><span className="page-link">…</span></li>}
          {pages.map((p) => (
            <li key={p} className={`page-item ${p === current ? 'active' : ''}`}>
              <button className="page-link" onClick={() => go(p)}>
                {p}
              </button>
            </li>
          ))}
          {end < last - 1 && <li className="page-item disabled"><span className="page-link">…</span></li>}
          {end < last && (
            <li className="page-item">
              <button className="page-link" onClick={() => go(last)}>
                {last}
              </button>
            </li>
          )}
          <li className={`page-item ${current === last ? 'disabled' : ''}`}>
            <button className="page-link" onClick={() => go(current + 1)}>
              <i className="bi bi-chevron-right" />
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}
