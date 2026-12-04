import { useId } from 'react';

export default function Select({
  label,
  error,
  helperText,
  required = false,
  id,
  className = '',
  children,
  ...props
}) {
  const autoId = useId();
  const selectId = id || autoId;

  return (
    <div className="ui-field">
      {label && (
        <label htmlFor={selectId} className="ui-label">
          {label}
          {required && <span className="ui-label-required">*</span>}
        </label>
      )}

      <select
        id={selectId}
        className={`ui-select ${error ? 'ui-input-error' : ''} ${className}`.trim()}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        {...props}
      >
        {children}
      </select>

      {error ? (
        <span className="ui-field-error" role="alert">
          {error}
        </span>
      ) : helperText ? (
        <span className="ui-field-helper">{helperText}</span>
      ) : null}
    </div>
  );
}
