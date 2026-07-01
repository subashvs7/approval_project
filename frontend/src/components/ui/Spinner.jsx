/**
 * Loading spinner. Use `fullPage` for route-level loading states,
 * otherwise it renders inline.
 */
export default function Spinner({ fullPage = false, label = 'Loading...', size = 'md' }) {
  const sizeClass = size === 'sm' ? 'spinner-border-sm' : '';

  const spinner = (
    <div className="d-flex flex-column align-items-center gap-2">
      <div className={`spinner-border text-primary ${sizeClass}`} role="status">
        <span className="visually-hidden">{label}</span>
      </div>
      {label && <span className="text-muted small">{label}</span>}
    </div>
  );

  if (fullPage) {
    return (
      <div
        className="d-flex justify-content-center align-items-center"
        style={{ minHeight: '60vh' }}
      >
        {spinner}
      </div>
    );
  }

  return spinner;
}
