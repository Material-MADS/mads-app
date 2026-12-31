import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { getFormValues, reducer as form } from 'redux-form';
import { afterEach, expect, it, vi } from 'vitest';
import NodeGraphForm from './NodeGraphForm';

// The page has jQuery; the form disables the Submit button with it.
vi.stubGlobal('$', () => ({ prop: () => {} }));

afterEach(cleanup);

const columns = ['c', 'd'].map((c) => ({ key: c, text: c, value: c }));
const valuesFor = (settings) => {
  const store = createStore(combineReducers({ form }));
  render(
    <Provider store={store}>
      <NodeGraphForm
        initialValues={{
          ...settings,
          options: { links: {}, nodes: {}, graphLayout: {}, extent: {} },
        }}
        columns={columns}
        colorTags={[]}
        onSubmit={() => {}}
      />
    </Provider>
  );
  const name = Object.keys(store.getState().form)[0];
  return getFormValues(name)(store.getState());
};

it.each([
  ['source', { sourceNodeColumn: 'gone', targetNodeColumn: 'c' }],
  ['target', { sourceNodeColumn: 'c', targetNodeColumn: 'gone' }],
])('forgets the columns when the %s is missing', (_, settings) => {
  const values = valuesFor(settings);
  expect(values.sourceNodeColumn).toBeUndefined();
  expect(values.targetNodeColumn).toBeUndefined();
});

it('keeps the columns that are there', () => {
  const settings = { sourceNodeColumn: 'c', targetNodeColumn: 'd' };
  expect(valuesFor(settings)).toMatchObject(settings);
});
