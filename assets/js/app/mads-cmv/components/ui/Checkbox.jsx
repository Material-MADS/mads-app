import React, { useId, useRef } from 'react';
import classNames from 'classnames';

/**
 * A checkbox, or a switch with toggle. It makes the elements that the
 * stylesheet of Semantic UI expects. onChange gets whether it is checked now.
 */
export function Checkbox({ checked, label, onChange, toggle, ...inputProps }) {
  const id = useId();
  const input = useRef(null);
  return (
    <div
      className={classNames(
        'ui',
        { checked, fitted: !label, toggle },
        'checkbox'
      )}
      // The browser does this for the label, but not for the space around it.
      onClick={(event) => {
        if (event.target === event.currentTarget) input.current.click();
      }}
    >
      <input
        {...inputProps}
        ref={input}
        id={id}
        type="checkbox"
        className="hidden"
        tabIndex={0}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      {/* The stylesheet draws the box in it, so also without a text */}
      <label htmlFor={id}>{label}</label>
    </div>
  );
}
