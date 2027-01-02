import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Loading, PageLoading } from './Loading';
import { Modal } from './Modal';

afterEach(cleanup);

// The elements around the text and their classes, without two for an animation
// that is not used.
const around = (text) => {
  const found = [];
  let node = screen.getByText(text);
  while (!node.classList.contains('dimmer')) {
    found.push([...node.classList].sort());
    node = node.parentNode;
  }
  const classes = [...node.classList].filter(
    (name) => name !== 'transition' && name !== 'visible'
  );
  return [...found, classes.sort(), node.parentNode === document.body];
};

// The snapshots are what semantic-ui-react 2.1.5 made, so that the stylesheet of
// Semantic UI fits.
it('covers what is around it', () => {
  render(<Loading>text</Loading>);
  expect(around('text')).toMatchSnapshot();
});

it('covers the page, which does not scroll meanwhile', () => {
  const view = render(<PageLoading>text</PageLoading>);
  expect(around('text')).toMatchSnapshot();
  expect(document.body.className.split(' ').sort()).toMatchSnapshot();
  view.unmount();
  expect(document.body.className).toBe('');
});

it('leaves the page fixed for a dialog that is still open', () => {
  const page = (isLoading) => (
    <>
      <Modal open>text</Modal>
      {isLoading && <PageLoading>wait</PageLoading>}
    </>
  );
  const view = render(page(true));
  view.rerender(page(false));
  expect(document.body.classList).toContain('dimmed');
  view.unmount();
  expect(document.body.className).toBe('');
});
