import React from 'react';
import { act, render } from '@testing-library/react';
import { applyMiddleware, bindActionCreators, createStore } from 'redux';
import thunk from 'redux-thunk';
import { Provider } from 'react-redux';
import { combineReducers } from 'redux';
import { expect, it, vi } from 'vitest';
import '../../../../jquery-global';
import * as Actions from '../../actions';
import CmvBase from '../../containers/CmvBase';
import View from '../../models/View';
import * as reducers from '../../reducers';

const grid = vi.hoisted(() => ({}));

vi.mock('react-grid-layout', () => ({
  Responsive: (props) => {
    grid.props = props;
    return props.children;
  },
  WidthProvider: (Component) => Component,
}));
vi.mock('../Views/ViewCatalog', () => ({
  config: [{ type: 'plain', component: () => null, settings: {} }],
}));
vi.mock('../AddViewButton', () => ({ default: () => null }));
vi.mock('../../containers/ColorTags', () => ({ default: () => null }));

const item = (i, x, w) => ({ i, x, y: 0, w, h: 2 });

it('keeps the position and the settings of a view that is resized', () => {
  const store = createStore(
    combineReducers(reducers),
    {
      views: ['1', '2'].map(
        (id) => new View({ id, type: 'plain', settings: { bins: 5 } })
      ),
    },
    applyMiddleware(thunk)
  );
  const { getByText } = render(
    <Provider store={store}>
      <CmvBase />
    </Provider>
  );
  act(() => getByText('Enable Mobility').click());

  const resized = item('2', 2, 4);
  const settled = item('2', 1, 4);
  // The grid reports the size and then, before it is drawn again, where the
  // views ended up.
  act(() => {
    const { onResizeStop, onLayoutChange } = grid.props;
    onResizeStop([item('1', 0, 1), resized], item('2', 2, 2), resized);
    onLayoutChange([item('1', 0, 1), settled]);
  });

  const [first, second] = store.getState().views;
  expect(first.rgl).toMatchObject(item('1', 0, 1));
  expect(second.rgl).toMatchObject(settled);
  expect(second.settings).toMatchObject({
    bins: 5,
    options: { extent: { height: 150 } },
  });
});
