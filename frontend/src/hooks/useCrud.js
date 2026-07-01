import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Drives a paginated, searchable, sortable, filterable list backed by a
 * crud service. Centralises all list state + data fetching so master pages
 * stay declarative.
 */
export default function useCrud(service, options = {}) {
  const {
    perPage = 10,
    initialSort = { by: 'id', dir: 'desc' },
    initialFilters = {},
  } = options;

  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState(initialSort);
  const [filters, setFilters] = useState(initialFilters);

  // Keep the service stable across renders.
  const serviceRef = useRef(service);
  serviceRef.current = service;

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const cleanFilters = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const params = {
        page,
        per_page: perPage,
        sort_by: sort.by,
        sort_dir: sort.dir,
        ...(search ? { search } : {}),
        ...cleanFilters,
      };
      const res = await serviceRef.current.list(params);
      setRows(res.data || []);
      setPagination(res.meta?.pagination || null);
    } catch {
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [page, perPage, sort, search, filters]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Reset to page 1 whenever the result set changes shape.
  useEffect(() => {
    setPage(1);
  }, [search, sort, filters]);

  const toggleSort = useCallback((key) => {
    setSort((s) =>
      s.by === key ? { by: key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { by: key, dir: 'asc' }
    );
  }, []);

  const create = useCallback(async (payload) => {
    const result = await serviceRef.current.create(payload);
    await fetchData();
    return result;
  }, [fetchData]);

  const update = useCallback(async (id, payload) => {
    const result = await serviceRef.current.update(id, payload);
    await fetchData();
    return result;
  }, [fetchData]);

  const remove = useCallback(async (id) => {
    await serviceRef.current.remove(id);
    // Step back a page if we just removed the only row on the last page.
    if (rows.length === 1 && page > 1) {
      setPage((p) => p - 1);
    } else {
      await fetchData();
    }
  }, [rows.length, page, fetchData]);

  return {
    rows,
    pagination,
    loading,
    page,
    setPage,
    search,
    setSearch,
    sort,
    toggleSort,
    filters,
    setFilters,
    refetch: fetchData,
    create,
    update,
    remove,
  };
}
