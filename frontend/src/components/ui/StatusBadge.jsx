/**
 * Active / Inactive status pill (status: 1 = Active, 0 = Inactive).
 */
export default function StatusBadge({ status }) {
  const active = Number(status) === 1;
  return (
    <span className={`badge rounded-pill ${active ? 'text-bg-success' : 'text-bg-secondary'}`}>
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}
