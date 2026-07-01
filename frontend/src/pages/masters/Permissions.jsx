import { useEffect, useState } from 'react';
import useCrud from '../../hooks/useCrud';
import PageHeader from '../../components/ui/PageHeader';
import SearchInput from '../../components/ui/SearchInput';
import DataTable from '../../components/ui/DataTable';
import Pagination from '../../components/ui/Pagination';
import StatusBadge from '../../components/ui/StatusBadge';
import permissionService from '../../services/permissionService';

const moduleLabel = (m) => (m || '—').replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export default function Permissions({ isEmbedded = false }) {
  const crud = useCrud(permissionService, { perPage: 20, initialSort: { by: 'module', dir: 'asc' } });
  const [modules, setModules] = useState([]);

  useEffect(() => {
    permissionService.modules().then(setModules).catch(() => {});
  }, []);

  const columns = [
    { key: 'module', label: 'Module', sortable: true, render: (r) => <span className="badge text-bg-light">{moduleLabel(r.module)}</span> },
    { key: 'name', label: 'Permission', sortable: true, render: (r) => <span className="fw-semibold">{r.name}</span> },
    { key: 'slug', label: 'Slug', sortable: true, render: (r) => <code>{r.slug}</code> },
    { key: 'status', label: 'Status', sortable: true, render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div>
      {!isEmbedded && <PageHeader title="Permissions" subtitle="The catalogue of system permissions (read-only)" />}

      <div className={`card border-0 ${isEmbedded ? '' : 'shadow-sm'}`}>
        <div className="card-body border-bottom d-flex flex-wrap gap-2 align-items-center justify-content-between">
          <SearchInput onSearch={crud.setSearch} placeholder="Search permissions..." />
          <select
            className="form-select form-select-sm"
            style={{ minWidth: 180 }}
            value={crud.filters.module ?? ''}
            onChange={(e) => crud.setFilters((f) => ({ ...f, module: e.target.value }))}
          >
            <option value="">All Modules</option>
            {modules.map((m) => (
              <option key={m} value={m}>
                {moduleLabel(m)}
              </option>
            ))}
          </select>
        </div>

        <DataTable
          columns={columns}
          rows={crud.rows}
          loading={crud.loading}
          sort={crud.sort}
          onSort={crud.toggleSort}
          emptyText="No permissions found."
        />
        <Pagination meta={crud.pagination} onPageChange={crud.setPage} />
      </div>
    </div>
  );
}
