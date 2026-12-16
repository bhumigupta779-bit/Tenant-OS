function Input({
  id,
  name,
  label,
  type = 'text',
  value,
  onChange,
  onBlur,
  placeholder,
  error,
  autoComplete,
  required = false,
  rightElement = null,
}) {
  const errorId = `${id}-error`;

  return (
    <div className="input-group">
      {label && (
        <label htmlFor={id} className="input-label">
          {label}
          {required && (
            <span className="input-required" aria-hidden="true">
              {' '}
              *
            </span>
          )}
        </label>
      )}

      <div className="input-wrapper">
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          placeholder={placeholder}
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`input-field ${error ? 'input-field--error' : ''} ${
            rightElement ? 'input-field--with-addon' : ''
          }`}
        />

        {rightElement && (
          <div className="input-right-addon">{rightElement}</div>
        )}
      </div>

      {error && (
        <p id={errorId} className="input-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default Input;
