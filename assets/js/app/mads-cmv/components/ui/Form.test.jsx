import React from 'react';
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Form } from './Form';

const html = (element) => {
  const view = render(element);
  const { container } = view;
  // The order of the attributes makes no difference.
  container.querySelectorAll('*').forEach((node) => {
    const all = [...node.attributes].sort((a, b) => (a.name < b.name ? -1 : 1));
    all.forEach(({ name }) => node.removeAttribute(name));
    all.forEach(({ name, value }) => node.setAttribute(name, value));
  });
  const { innerHTML } = container;
  view.unmount();
  return innerHTML;
};

// The snapshots are what semantic-ui-react 2.1.5 made, so that the stylesheet of
// Semantic UI fits.
describe('makes the elements that the stylesheet expects', () => {
  const layout = (F) => (
    <F onSubmit={() => {}} className="own" id="form">
      <F.Group>
        <F.Field>
          <label>Name</label>
          <input />
        </F.Field>
        {[1, 2, 3, 4, 6, 7, 12, 16].map((width) => (
          <F.Field key={width} width={width} style={{ marginTop: 'auto' }} />
        ))}
      </F.Group>
      <F.Group widths="equal" style={{ paddingTop: '6px' }} />
      <F.Group widths="four" />
      <F.Group widths={3} className="own" />
      <F.Field className="own" id="field" />
    </F>
  );

  it('for a form with groups and fields', () => {
    expect(html(layout(Form))).toMatchSnapshot();
  });
});

it('hands the event to onSubmit and does not leave the page', () => {
  const onSubmit = vi.fn();
  const { container } = render(<Form onSubmit={onSubmit} />);
  // fireEvent returns false if the default action was prevented.
  expect(fireEvent.submit(container.querySelector('form'))).toBe(false);
  expect(onSubmit).toHaveBeenCalledOnce();
  expect(onSubmit.mock.calls[0][0].type).toBe('submit');
});
