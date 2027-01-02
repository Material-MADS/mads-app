import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import AddViewButton from './AddViewButton';

// The real catalog loads all charts.
vi.mock('./Views/ViewCatalog', () => ({
  specialPass: [],
  config: [
    { type: 'bar', name: 'Bar', category: 'Visualization', enabled: true },
    {
      type: 'histogram',
      name: 'Histogram',
      category: 'Analysis',
      enabled: true,
    },
  ],
}));

afterEach(cleanup);

const setUp = () => {
  const addView = vi.fn();
  render(
    <AddViewButton actions={{ addView }} views={[]} userInfo={{ user: null }} />
  );
  const open = () =>
    fireEvent.click(screen.getByRole('button', { name: 'Add View' }));
  open();
  return {
    added: () => addView.mock.calls.map(([view]) => view.type),
    open,
    input: () => screen.getByRole('combobox'),
  };
};
const press = (key, element = document.activeElement) =>
  fireEvent.keyDown(element, { key, keyCode: key === 'Enter' ? 13 : 0 });
const type = (input, value) => {
  input.focus();
  fireEvent.change(input, { target: { value } });
};

it('adds what was selected with the mouse', () => {
  const t = setUp();
  fireEvent.click(t.input());
  fireEvent.click(screen.getByRole('option', { name: 'Histogram' }));
  expect(t.added()).toEqual([]);
  fireEvent.click(screen.getByRole('button', { name: 'Ok' }));
  expect(t.added()).toEqual(['histogram']);
});

it('adds with the keys: Enter selects, and once more adds', () => {
  const t = setUp();
  type(t.input(), 'histogram');
  press('Enter');
  expect(t.added()).toEqual([]);
  press('Enter');
  expect(t.added()).toEqual(['histogram']);
});

it('adds what was selected last', () => {
  const t = setUp();
  type(t.input(), 'histogram');
  press('Enter');
  type(t.input(), 'bar');
  press('Enter');
  expect(t.added()).toEqual([]);
  press('Enter');
  expect(t.added()).toEqual(['bar']);
});

it('does not find the headings', () => {
  const t = setUp();
  fireEvent.click(t.input());
  expect(screen.getByText('Category: Visualization')).toBeTruthy();
  type(t.input(), 'category');
  expect(screen.queryAllByRole('option')).toEqual([]);
});

it('closes the list with Escape, then the dialog', () => {
  const t = setUp();
  type(t.input(), 'bar');
  press('Escape');
  expect(t.input().getAttribute('aria-expanded')).toBe('false');
  press('Escape');
  expect(screen.queryByText('Select View')).toBeNull();
});

it('starts without a selection every time', () => {
  const t = setUp();
  type(t.input(), 'bar');
  press('Enter');
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  t.open();
  press('Enter', t.input());
  expect(t.added()).toEqual([]);
});
