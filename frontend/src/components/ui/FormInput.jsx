import { forwardRef } from 'react';

/**
 * Reusable Bootstrap 5 form control integrated with react-hook-form.
 * Pass the field via {...register('name')} plus the error object.
 *
 *   <FormInput label="Email" type="email" error={errors.email}
 *              {...register('email')} />
 */
const FormInput = forwardRef(function FormInput(
  { label, type = 'text', error, hint, required = false, className = '', ...rest },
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
      <input
        ref={ref}
        type={type}
        className={`form-control ${invalid ? 'is-invalid' : ''}`}
        {...rest}
      />
      {hint && !invalid && <div className="form-text">{hint}</div>}
      {invalid && <div className="invalid-feedback d-block">{error.message}</div>}
    </div>
  );
});

export default FormInput;
