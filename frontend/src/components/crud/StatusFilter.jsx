/**
 * Reusable Active/Inactive status filter dropdown for list toolbars.
 */
export default function StatusFilter({ value, onChange }) {
  return (
    <select
      className="form-select form-select-sm"
      style={{ minWidth: 140 }}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">All Statuses</option>
      <option value="1">Active</option>
      <option value="0">Inactive</option>
    </select>
  );
}
