import React, { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Checkbox as SemanticCheckbox } from 'semantic-ui-react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Checkbox } from './Checkbox';

afterEach(cleanup);

// What the stylesheet uses. The own label belongs to the input by an id, which
// the old one did not have.
const outline = (element) => {
  const root = render(element).container.firstChild;
  return [root, ...root.children].map((node) => [
    node.tagName,
    [...node.classList].sort(),
    node.getAttribute('type'),
    node.getAttribute('name'),
    node.checked,
    node.tabIndex,
    node.tagName === 'LABEL' && node.textContent,
  ]);
};

it.each([
  ['off', { checked: false }],
  ['on', { checked: true }],
  ['a switch', { checked: false, toggle: true }],
  ['a switch that is on', { checked: true, toggle: true }],
  ['with a label', { checked: false, label: 'Use data', name: 'a' }],
])('makes the same elements as semantic-ui-react: %s', (_, props) => {
  const onChange = () => {};
  expect(outline(<Checkbox {...props} onChange={onChange} />)).toEqual(
    outline(<SemanticCheckbox {...props} onChange={onChange} />)
  );
});

describe('changes once for each click', () => {
  const setUp = (props) => {
    const onChange = vi.fn();
    function Field() {
      const [checked, setChecked] = useState(false);
      return (
        <Checkbox
          {...props}
          checked={checked}
          onChange={(next) => {
            onChange(next);
            setChecked(next);
          }}
        />
      );
    }
    const { container } = render(<Field />);
    return { onChange, root: container.firstChild };
  };

  it.each([
    ['the box', ({ root }) => root],
    ['the label', ({ root }) => root.querySelector('label')],
    ['the input, as the space key does', () => screen.getByRole('checkbox')],
  ])('on %s', (_, find) => {
    const t = setUp({ toggle: true });
    fireEvent.click(find(t));
    expect(t.onChange.mock.calls).toEqual([[true]]);
    expect(screen.getByRole('checkbox').checked).toBe(true);
    fireEvent.click(find(t));
    expect(t.onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('and its label names it', () => {
    setUp({ label: 'Use data' });
    expect(screen.getByRole('checkbox', { name: 'Use data' })).toBeTruthy();
  });
});
