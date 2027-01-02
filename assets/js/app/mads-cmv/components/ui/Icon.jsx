import React from 'react';
import classNames from 'classnames';

/**
 * An icon of Semantic UI, by its name there. Without an aria-label it is only a
 * decoration, which assistive technology skips.
 */
export const Icon = ({ className, name, size, ...otherProps }) => (
  <i
    aria-hidden={otherProps['aria-label'] ? undefined : 'true'}
    {...otherProps}
    className={classNames(name, size, 'icon', className)}
  />
);
