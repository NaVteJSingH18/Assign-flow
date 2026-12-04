import { useId } from 'react';

export default function Input({
  label,
  error,
  helperText,
  leftIcon = null,
  rightSlot = null,
  required = false,
  id,
  className = '',
  ...props
}) {
  const autoId = useId();
  const inputId = id || autoId;

  const inputClasses = [
    'ui-input',
    leftIcon ? 'ui-input-has-left' : '',
    rightSlot ? 'ui-input-has-right' : '',
    error ? 'ui-input-error' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="ui-field">
      {label && (
        <label htmlFor={inputId} className="ui-label">
          {label}
          {required && <span className="ui-label-required">*</span>}
        </label>
      )}

      <div className="ui-input-wrap">
        {leftIcon && (
          <span className="ui-input-icon-left" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          className={inputClasses}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          {...props}
        />
        {rightSlot && <div className="ui-input-right-slot">{rightSlot}</div>}
      </div>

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
