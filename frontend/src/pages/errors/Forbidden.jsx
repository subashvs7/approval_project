import { Link } from 'react-router-dom';

export default function Forbidden() {
  return (
    <div className="aps-error-page">
      <div className="text-center">
        <div className="display-1 fw-bold text-danger">403</div>
        <h1 className="h4 fw-bold">Access denied</h1>
        <p className="text-muted">You don't have permission to view this page.</p>
        <Link to="/dashboard" className="btn btn-primary mt-2">
          <i className="bi bi-house-door me-2" /> Back to dashboard
        </Link>
      </div>
    </div>
  );
}
