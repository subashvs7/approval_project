import { useEffect, useState } from 'react';
import useDebounce from '../../hooks/useDebounce';

/**
 * Debounced search box. Calls onSearch with the debounced term.
 */
export default function SearchInput({ onSearch, placeholder = 'Search...', delay = 400 }) {
  const [value, setValue] = useState('');
  const debounced = useDebounce(value, delay);

  useEffect(() => {
    onSearch(debounced.trim());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  return (
    <div className="input-group" style={{ maxWidth: 320 }}>
      <span className="input-group-text bg-white border-end-0">
        <i className="bi bi-search text-muted" />
      </span>
      <input
        type="search"
        className="form-control border-start-0"
        placeholder={placeholder}
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </div>
  );
}
