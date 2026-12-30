import React from 'react';
import { act, cleanup, render } from '@testing-library/react';
import { applyMiddleware, combineReducers, createStore } from 'redux';
import thunk from 'redux-thunk';
import { Provider } from 'react-redux';
import { afterEach, expect, it, vi } from 'vitest';
import '../../../../jquery-global';
import * as Actions from '../../actions';
import CmvBase from '../../containers/CmvBase';
import { resizedExtent } from '../../operations/layout';
import View from '../../models/View';
import * as reducers from '../../reducers';

const grid = vi.hoisted(() => ({}));

vi.mock('react-grid-layout', () => ({
  default: (props) => {
    grid.props = props;
    return props.children;
  },
  WidthProvider: (Component) => Component,
}));
vi.mock('../Views/ViewCatalog', () => ({
  config: [
    {
      type: 'plain',
      component: () => <div className="view-container" />,
      settings: {},
    },
  ],
}));
vi.mock('../../containers/AddView', () => ({ default: () => null }));
vi.mock('../../containers/ColorTags', () => ({ default: () => null }));

afterEach(cleanup);

const item = (i, x, w, h) => ({ i, x, y: 0, w, h });

it.each([
  ['with a size', { width: 380, height: 270 }, { width: 480, height: 320 }],
  // The pie chart starts like this: the view is 388 x 288 pixels.
  ['without a size', { width: 0, height: 0 }, { width: 488, height: 338 }],
])('resizes a view %s and keeps its settings', (_, extent, expected) => {
  // jsdom has no layout. A column is 1 pixel wide.
  const size = (name, ofView, ofGrid) =>
    vi
      .spyOn(HTMLElement.prototype, name, 'get')
      .mockImplementation(function () {
        return this.className === 'view-container' ? ofView : ofGrid;
      });
  size('offsetWidth', 388, 1200);
  size('offsetHeight', 288, 600);
  const store = createStore(
    combineReducers(reducers),
    {
      views: ['1', '2'].map(
        (id) =>
          new View({
            id,
            type: 'plain',
            settings: { bins: 5, options: { extent } },
          })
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

  const first = item('1', 0, 400, 300);
  const resized = item('2', 400, 500, 350);
  act(() =>
    grid.props.onResizeStop([first, resized], item('2', 400, 400, 300), resized)
  );

  const { views } = store.getState();
  expect(views[0].rgl).toMatchObject(first);
  expect(views[1].rgl).toMatchObject(resized);
  expect(views[1].settings).toEqual({
    bins: 5,
    options: { extent: expected },
  });
});

// The grid rounds the size that was not changed to whole columns or rows.
it.each([0, 1.6, -1.6])(
  'leaves the size that was not changed (%s pixels)',
  (rounding) => {
    expect(
      resizedExtent({ width: 0, height: 270 }, { width: 390, height: 290 }, [
        rounding,
        -50,
      ])
    ).toEqual({ width: 0, height: 220 });
  }
);
