import React from 'react';
import classNames from 'classnames';

// A form with its groups of fields. They make the elements that the stylesheet
// of Semantic UI expects.

const words =
  'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen'.split(
    ' '
  );
const toWord = (width) => words[width - 1] ?? width;

/** A field, with a width of one to sixteen columns. */
function Field({ className, width, ...otherProps }) {
  return (
    <div
      {...otherProps}
      className={classNames(
        width && [toWord(width), 'wide'],
        'field',
        className
      )}
    />
  );
}

/** Fields side by side: of equal widths, or as many as widths says in a row. */
function Group({ className, widths, ...otherProps }) {
  return (
    <div
      {...otherProps}
      className={classNames(
        widths === 'equal' ? 'equal width' : toWord(widths),
        'fields',
        className
      )}
    />
  );
}

export function Form({ className, onSubmit, ...otherProps }) {
  return (
    <form
      {...otherProps}
      className={classNames('ui form', className)}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit?.(event);
      }}
    />
  );
}

Form.Field = Field;
Form.Group = Group;
