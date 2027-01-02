import React from 'react';
import { expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { reducer as form } from 'redux-form';
import api from '../../api';
import GaussianProcessForm from './GaussianProcessForm';

// The real one needs babel-runtime, which the tests cannot find.
vi.mock('pandas-js', () => ({
  DataFrame: class {
    constructor(rows) {
      this.rows = rows;
    }
    get(column) {
      return { values: { toArray: () => this.rows.map((r) => r[column]) } };
    }
  },
}));

it('asks for the score of the chosen columns', async () => {
  const request = vi
    .spyOn(api.views, 'sendRequestViewUpdate')
    .mockResolvedValue({ data: { serverReply: '0.9' } });
  const data = [
    { a: 1, b: 2, c: 3 },
    { a: 4, b: 5, c: 6 },
  ];
  render(
    <Provider store={createStore(combineReducers({ form }))}>
      <GaussianProcessForm
        initialValues={{
          featureColumns: [{ column: 'a' }],
          targetColumn: 'b',
          kernel: 'rbf',
          options: {},
        }}
        defaultOptions={{}}
        columns={[]}
        colorTags={[]}
        dataset={{ main: { data } }}
        onSubmit={() => {}}
      />
    </Provider>
  );
  fireEvent.click(screen.getByRole('button', { name: 'Get Score' }));
  await screen.findByText('Score: 0.9');
  expect(request.mock.calls[0][1]).toEqual({ a: [1, 4], b: [2, 5] });
  cleanup();
});
