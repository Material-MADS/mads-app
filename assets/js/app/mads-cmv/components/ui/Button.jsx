import React from 'react';
import classNames from 'classnames';
import { Icon } from './Icon';

// Buttons. They make the elements that the stylesheet of Semantic UI expects.

/**
 * A button with children, or with an icon (the name of one) and a content. With
 * children, icon only tells that they are an icon. onClick gets only the event.
 */
export function Button({
  active,
  as: Element = 'button',
  basic,
  children,
  className,
  color,
  compact,
  content,
  disabled,
  icon,
  loading,
  negative,
  positive,
  primary,
  size,
  toggle,
  ...otherProps
}) {
  return (
    <Element
      aria-pressed={toggle ? Boolean(active) : undefined}
      role={Element === 'button' ? undefined : 'button'}
      tabIndex={disabled ? -1 : undefined}
      {...otherProps}
      disabled={disabled}
      className={classNames(
        'ui',
        color,
        size,
        {
          active,
          basic,
          compact,
          disabled,
          icon,
          loading,
          negative,
          positive,
          primary,
          toggle,
        },
        'button',
        className
      )}
    >
      {children ?? (
        <>
          {icon && <Icon name={icon} />}
          {content}
        </>
      )}
    </Element>
  );
}

/** Buttons that belong together, side by side. */
export const ButtonGroup = ({ children }) => (
  <div className="ui buttons">{children}</div>
);
