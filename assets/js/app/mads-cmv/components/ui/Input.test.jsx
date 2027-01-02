import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { Input } from './Input';

afterEach(cleanup);

const describeNode = (node) =>
  node.nodeType === Node.TEXT_NODE
    ? node.data
    : [
        node.tagName,
        Object.fromEntries(
          [...node.attributes].map(({ name, value }) => [
            name,
            name === 'class' ? [...new Set(node.classList)].sort() : value,
          ])
        ),
        [...node.childNodes].map(describeNode),
      ];
const elements = (element) => describeNode(render(element).container);

// The snapshots are what semantic-ui-react 2.1.5 made, so that the stylesheet of
// Semantic UI fits.
it.each([
  ['text', { name: 'a', value: 'b', placeholder: 'c' }],
  ['a number', { type: 'number', value: 2, step: 0.1, min: 1, max: 3 }],
  ['as wide as the field', { value: '', fluid: true }],
  ['with a label', { value: 400, label: 'Width' }],
  ['an error', { value: '', error: true }],
  ['disabled', { value: '', disabled: true }],
  ['read only', { value: '', readOnly: true }],
  ['a style', { value: '', style: { width: '100%' } }],
])('makes the elements that the stylesheet expects: %s', (_, props) => {
  const onChange = () => {};
  expect(elements(<Input {...props} onChange={onChange} />)).toMatchSnapshot();
});

it('tells the new value', () => {
  const onChange = vi.fn();
  render(<Input value="a" onChange={onChange} />);
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'ab' } });
  expect(onChange.mock.calls).toEqual([['ab']]);
});
