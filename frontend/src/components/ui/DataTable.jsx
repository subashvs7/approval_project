import Spinner from './Spinner';

/**
 * Reusable data table with sortable headers, loading and empty states.
 *
 * columns: [{ key, label, sortable?, sortKey?, render?(row), className?, width? }]
 * actions: optional (row) => ReactNode rendered in a trailing actions column.
 */
export default function DataTable({
  columns,
  rows,
  loading,
  sort,
  onSort,
  actions,
  emptyText = 'No records found.',
  emptyIcon = 'bi-inbox',
}) {
  const colSpan = columns.length + (actions ? 1 : 0);

  const sortIcon = (col) => {
    const key = col.sortKey || col.key;
    if (sort?.by !== key) return <i className="bi bi-arrow-down-up text-muted ms-1 small" />;
    return sort.dir === 'asc' ? (
      <i className="bi bi-sort-up ms-1 small" />
    ) : (
      <i className="bi bi-sort-down ms-1 small" />
    );
  };

  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle mb-0">
        <thead className="table-light">
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                style={col.width ? { width: col.width } : undefined}
                className={`${col.sortable ? 'user-select-none' : ''} ${col.className || ''}`}
                role={col.sortable ? 'button' : undefined}
                onClick={() => col.sortable && onSort(col.sortKey || col.key)}
              >
                {col.label}
                {col.sortable && sortIcon(col)}
              </th>
            ))}
            {actions && <th className="text-end">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={colSpan} className="text-center py-5">
                <Spinner label="Loading..." />
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={colSpan} className="text-center text-muted py-5">
                <i className={`bi ${emptyIcon} fs-1 d-block mb-2`} />
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id}>
                {columns.map((col) => (
                  <td key={col.key} className={col.className || ''}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
                {actions && <td className="text-end text-nowrap">{actions(row)}</td>}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
