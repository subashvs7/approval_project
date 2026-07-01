import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="aps-error-page">
      <div className="text-center">
        <div className="display-1 fw-bold text-primary">404</div>
        <h1 className="h4 fw-bold">Page not found</h1>
        <p className="text-muted">The page you are looking for doesn't exist or has moved.</p>
        <Link to="/dashboard" className="btn btn-primary mt-2">
          <i className="bi bi-house-door me-2" /> Back to dashboard
        </Link>
      </div>
    </div>
  );
}
