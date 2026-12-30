import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import { reducer as form } from 'redux-form';
import FeatureEngineeringForm from './FeatureEngineeringForm';
import MonteCatForm from './MonteCatForm';

// It loads Bokeh, which needs a canvas; jsdom has none.
vi.mock('../VisComponents/PeriodicTableVis', () => ({ default: () => null }));

afterEach(cleanup);

// A selector that makes a new object each time redraws the form on every
// change of the store. React Redux warns about it.
it.each([
  ['FeatureEngineering', FeatureEngineeringForm],
  ['MonteCat', MonteCatForm],
])('the form of %s selects stable values', (_, Form) => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const store = createStore(
    combineReducers({
      form,
      views: () => [],
      dataset: () => ({}),
      dataSources: () => ({ items: [], selectedDataSource: null }),
    }),
    { form: {}, views: [], dataset: {} }
  );
  render(
    <Provider store={store}>
      <Form
        initialValues={{ options: {} }}
        defaultOptions={{}}
        columns={[]}
        colorTags={[]}
        onSubmit={() => {}}
      />
    </Provider>
  );
  const messages = warn.mock.calls.map(([message]) => String(message));
  expect(messages.filter((m) => m.includes('Selector'))).toEqual([]);
});
