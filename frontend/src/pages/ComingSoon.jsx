import { useLocation } from 'react-router-dom';

/**
 * Honest placeholder for modules scheduled in later development phases.
 * The route exists and is permission-gated; the screen is built in its phase.
 */
export default function ComingSoon() {
  const { pathname } = useLocation();
  const name = pathname
    .replace('/', '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-body text-center py-5">
        <i className="bi bi-cone-striped fs-1 text-warning d-block mb-3" />
        <h2 className="h4 fw-bold mb-1">{name}</h2>
        <p className="text-muted mb-0">
          This module is part of an upcoming development phase and will be available soon.
        </p>
      </div>
    </div>
  );
}
