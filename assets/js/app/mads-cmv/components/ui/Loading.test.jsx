import React from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { Dimmer, Loader } from 'semantic-ui-react';
import { afterEach, expect, it } from 'vitest';
import { Loading, PageLoading } from './Loading';
import { Modal } from './Modal';

afterEach(cleanup);

// The elements around the text and their classes. The old ones had two more for
// an animation that was never used.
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

it('covers what is around it', () => {
  render(
    <>
      <Dimmer active>
        <Loader indeterminate>old</Loader>
      </Dimmer>
      <Loading>new</Loading>
    </>
  );
  expect(around('new')).toEqual(around('old'));
});

it('covers the page, which does not scroll meanwhile', () => {
  const old = render(
    <Dimmer active page>
      <Loader size="huge">old</Loader>
    </Dimmer>
  );
  const expected = [around('old'), document.body.className.split(' ').sort()];
  old.unmount();
  expect(document.body.className).toBe('');

  const view = render(<PageLoading>new</PageLoading>);
  expect([around('new'), document.body.className.split(' ').sort()]).toEqual(
    expected
  );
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
