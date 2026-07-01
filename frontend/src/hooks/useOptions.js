import { useEffect, useState } from 'react';

/**
 * Loads dropdown options [{ id, label }] from an async loader and maps them
 * to { value, label } for FormSelect. Re-runs when deps change (e.g. a
 * dependent company filter).
 */
export default function useOptions(loader, deps = []) {
  const [options, setOptions] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.resolve(loader())
      .then((data) => {
        if (active) {
          setOptions((data || []).map((o) => ({ value: String(o.id), label: o.label })));
        }
      })
      .catch(() => active && setOptions([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { options, loading };
}
