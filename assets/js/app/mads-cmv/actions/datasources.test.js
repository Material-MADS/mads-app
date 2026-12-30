import { afterEach, expect, it, vi } from 'vitest';
import { applyMiddleware, combineReducers, createStore } from 'redux';
import thunk from 'redux-thunk';
import api from '../api';
import { dataset, dataSources } from '../reducers';
import { fetchDataSourceContent, selectDataSource } from './datasources';

afterEach(() => vi.restoreAllMocks());

it('keeps the data of the selected source if older data arrives later', async () => {
  const arrive = {};
  vi.spyOn(api.datasources, 'fetchDataSourceContent').mockImplementation(
    (id) =>
      new Promise((resolve) => {
        arrive[id] = () => resolve({ json: async () => ({ data: [id] }) });
      })
  );
  const store = createStore(
    combineReducers({ dataset, dataSources }),
    applyMiddleware(thunk)
  );
  const loads = ['a', 'b'].map((id) => {
    store.dispatch(selectDataSource(id));
    return store.dispatch(fetchDataSourceContent(id));
  });
  arrive.b();
  await loads[1];
  arrive.a();
  await loads[0];
  expect(store.getState().dataset.main).toEqual({ data: ['b'] });
});
