import { describe, expect, it } from 'vitest';
import * as actions from '../actions';
import ColorTag from '../models/ColorTag';
import View from '../models/View';
import * as reducers from '.';

const unknown = { type: 'SOMETHING_ELSE' };

describe('all reducers', () => {
  it.each(Object.entries(reducers))(
    '%s starts with a state and keeps it for other actions',
    (name, reducer) => {
      const state = reducer(undefined, unknown);
      expect(state).toBeDefined();
      expect(reducer(state, unknown)).toBe(state);
    }
  );
});

describe('views', () => {
  const [a, b, c] = ['a', 'b', 'c'].map((id) => new View({ id }));
  const ids = (state) => state.map((view) => view.id).join('');

  it('adds a view at the end, or at the given place', () => {
    const state = [a, b];
    expect(ids(reducers.views(state, actions.addView(c)))).toBe('abc');
    expect(ids(reducers.views(state, actions.addView(c, 0)))).toBe('cab');
    expect(ids(reducers.views(state, actions.addView(c, 1)))).toBe('acb');
    expect(ids(state)).toBe('ab');
  });

  it('removes a view', () => {
    expect(ids(reducers.views([a, b, c], actions.removeView('b')))).toBe('ac');
  });

  it('changes the settings of one view', () => {
    const state = [new View({ id: 'a' }), new View({ id: 'b' })];
    const next = reducers.views(state, actions.updateView('b', { bins: 5 }));
    expect(next).not.toBe(state);
    expect(next.map((view) => view.settings)).toEqual([{}, { bins: 5 }]);
    expect(state[1].settings).toEqual({});
    expect(next[0]).toBe(state[0]);
  });

  it('moves the views', () => {
    const state = [new View({ id: 'a' }), new View({ id: 'b' })];
    const layout = [
      { i: 'b', x: 1, y: 0, w: 3, h: 2 },
      { i: 'a', x: 0, y: 0, w: 1, h: 2 },
    ];
    const next = reducers.views(state, actions.updateLayout(layout));
    expect(next.map((view) => view.rgl)).toEqual([layout[1], layout[0]]);
    expect(state.map((view) => view.rgl)).toEqual([{}, {}]);
  });
});

describe('colorTags', () => {
  const red = () =>
    new ColorTag({ id: 'r', color: '#ff0000', itemIndices: [1, 2] });
  const blue = () => new ColorTag({ id: 'b', color: '#0000ff' });

  it('adds and removes a tag', () => {
    const state = reducers.colorTags([red()], actions.addColorTag(blue()));
    expect(state).toEqual([red(), blue()]);
    expect(reducers.colorTags(state, actions.removeColorTag('r'))).toEqual([
      blue(),
    ]);
  });

  it('changes the color and keeps the rows', () => {
    const next = reducers.colorTags(
      [red(), blue()],
      actions.updateColorTag('r', { color: '#00ff00' })
    );
    expect(next[0]).toEqual({ ...red(), color: '#00ff00' });
    expect(next[1]).toEqual(blue());
  });

  it('changes the rows and keeps the color', () => {
    const [next] = reducers.colorTags(
      [red()],
      actions.updateColorTag('r', { itemIndices: [7] })
    );
    expect(next).toEqual({ ...red(), itemIndices: [7] });
  });
});

describe('dataset', () => {
  it('keeps the data of each view next to the main data', () => {
    let state = reducers.dataset(undefined, {
      type: actions.DATASET_MAIN_UPDATE,
      data: { x: [1] },
    });
    state = reducers.dataset(state, {
      type: actions.DATASET_ADD_VIEW,
      id: 'v1',
      data: { y: [2] },
    });
    expect(state).toEqual({ main: { x: [1] }, v1: { y: [2] } });
    state = reducers.dataset(state, {
      type: actions.DATASET_REMOVE_VIEW,
      id: 'v1',
    });
    expect(state.v1).toBeUndefined();
    expect(state.main).toEqual({ x: [1] });
  });
});

describe('selection', () => {
  it('copies the selected rows', () => {
    const items = [3, 1];
    const state = reducers.selection([9], actions.updateSelection(items));
    expect(state).toEqual([3, 1]);
    expect(state).not.toBe(items);
  });
});

describe.each([
  ['userInfo', 'USER_INFO', 'isLoggedIn'],
  ['workspaceInfo', 'WORKSPACE_INFO', 'isStored'],
])('%s', (name, prefix, flag) => {
  const after = (step, data) =>
    reducers[name]({}, { type: actions[`${prefix}_${step}`], data });

  it('is off until data arrives, and after a failure', () => {
    expect(after('REQUEST')[flag]).toBe(false);
    expect(after('SUCCESS', { id: 1 })[flag]).toBe(true);
    expect(after('SUCCESS', {})[flag]).toBe(false);
    expect(after('FAILURE')[flag]).toBe(false);
  });
});
