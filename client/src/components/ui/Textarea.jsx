import { useId } from 'react';

export default function Textarea({
  label,
  error,
  helperText,
  required = false,
  id,
  className = '',
  ...props
}) {
  const autoId = useId();
  const textareaId = id || autoId;

  return (
    <div className="ui-field">
      {label && (
        <label htmlFor={textareaId} className="ui-label">
          {label}
          {required && <span className="ui-label-required">*</span>}
        </label>
      )}

      <textarea
        id={textareaId}
        className={`ui-textarea ${error ? 'ui-input-error' : ''} ${className}`.trim()}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        {...props}
      />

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
