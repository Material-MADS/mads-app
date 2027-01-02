import React from 'react';
import classNames from 'classnames';

/**
 * A text or number to write. It makes the elements that the stylesheet of
 * Semantic UI expects. onChange gets the new value.
 */
export const Input = ({
  disabled,
  error,
  fluid,
  label,
  onChange,
  style,
  type = 'text',
  ...inputProps
}) => (
  <div
    className={classNames(
      'ui',
      { disabled, error, fluid, labeled: label },
      'input'
    )}
    style={style}
  >
    {label && <div className="ui label">{label}</div>}
    <input
      {...inputProps}
      type={type}
      disabled={disabled}
      tabIndex={disabled ? -1 : undefined}
      onChange={(event) => onChange(event.target.value)}
    />
  </div>
);
