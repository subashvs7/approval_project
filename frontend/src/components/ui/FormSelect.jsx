import { forwardRef } from 'react';

/**
 * Reusable Bootstrap select integrated with react-hook-form.
 * options: [{ value, label }]
 *
 * Accepts an explicit `value` prop so the select stays controlled even
 * when the options list loads asynchronously (e.g. cascading dropdowns).
 */
const FormSelect = forwardRef(function FormSelect(
  { label, error, options = [], placeholder = 'Select...', required = false, className = '', value, onChange, ...rest },
  ref
) {
  const invalid = Boolean(error);

  return (
    <div className={`mb-3 ${className}`}>
      {label && (
        <label className="form-label fw-semibold">
          {label}
          {required && <span className="text-danger ms-1">*</span>}
        </label>
      )}
      <select
        ref={ref}
        className={`form-select ${invalid ? 'is-invalid' : ''}`}
        value={value ?? ''}
        onChange={onChange}
        {...rest}
      >
        <option value="">{placeholder}</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      {invalid && <div className="invalid-feedback d-block">{error.message}</div>}
    </div>
  );
});

export default FormSelect;
