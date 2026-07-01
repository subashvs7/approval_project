import { useEffect, useState } from 'react';

/**
 * Returns a debounced copy of a value (default 400ms). Used to throttle
 * search input before hitting the API.
 */
export default function useDebounce(value, delay = 400) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);

  return debounced;
}
