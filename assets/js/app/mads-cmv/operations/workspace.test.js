import { describe, expect, it } from 'vitest';
import {
  hasUnsavedChanges,
  nameDataSourceOfGraphs,
  workspaceContents,
} from './workspace';

const linkList = [{ sn: 'Pt', tn: 'Ni', lw: 1 }];
const graph = (settings) => ({ id: '1', type: 'nodeGraph', settings });
const contents = (view, dataset = {}) => ({
  dataSources: { selectedDataSource: 'a' },
  dataset: { main: { data: [] }, ...dataset },
  views: [view],
});

describe('nameDataSourceOfGraphs', () => {
  it('takes the selected data source for a graph saved without one', () => {
    const { views } = nameDataSourceOfGraphs(
      contents(graph({ sourceNodeColumn: 'x', data: { linkList } }))
    );
    expect(views[0].settings).toEqual({
      sourceNodeColumn: 'x',
      data: { linkList, dataSource: 'a' },
    });
  });

  it('does the same for links that are saved in the dataset', () => {
    const { dataset } = nameDataSourceOfGraphs(
      contents(graph({}), { 1: { linkList } })
    );
    expect(dataset).toEqual({
      main: { data: [] },
      1: { linkList, dataSource: 'a' },
    });
  });

  it('keeps a saved data source', () => {
    const { views } = nameDataSourceOfGraphs(
      contents(graph({ data: { linkList, dataSource: 'b' } }))
    );
    expect(views[0].settings.data.dataSource).toBe('b');
  });

  it('leaves other content alone', () => {
    const network = { id: '1', type: 'networkAnalysis', settings: {} };
    for (const saved of [
      contents(graph({})),
      contents(network, { 1: { linkList } }),
      { views: [graph({ data: { linkList } })] },
      {},
    ])
      expect(nameDataSourceOfGraphs(structuredClone(saved))).toEqual(saved);
  });
});

describe('hasUnsavedChanges', () => {
  const view = (id, bins, rgl) => ({ id, type: 'x', settings: { bins }, rgl });
  const state = {
    userInfo: { isLoggedIn: true },
    colorTags: [{ id: 'c', color: 'red', itemIndices: [1] }],
    dataSources: { isFetching: false, items: [], selectedDataSource: 'a' },
    dataset: { main: { x: [1, 2] }, 1: { hist: [3] } },
    selection: [],
    views: [view('1', 5), view('2', 5)],
  };
  const saved = workspaceContents(state);
  const after = (changes) =>
    hasUnsavedChanges({ ...state, savedContents: saved, ...changes });

  it('is false after saving, and for an equal copy', () => {
    expect(after({})).toBe(false);
    expect(after({ views: structuredClone(state.views) })).toBe(false);
  });

  it.each([
    ['a view is removed', { views: [view('1', 5)] }],
    ['a setting is changed', { views: [view('1', 6), view('2', 5)] }],
    ['the views are in another order', { views: [view('2', 5), view('1', 5)] }],
    [
      'a view was dragged and can still be moved',
      {
        views: [
          view('1', 5, { x: 400, y: 0, w: 400, h: 300 }),
          view('2', 5, { x: 0, y: 0, w: 400, h: 300 }),
        ],
      },
    ],
    ['a color is removed', { colorTags: [] }],
    ['a result is new', { dataset: { ...state.dataset, 1: { hist: [4] } } }],
    [
      'another data source is selected',
      { dataSources: { ...state.dataSources, selectedDataSource: 'b' } },
    ],
  ])('is true when %s', (_, changes) => {
    expect(after(changes)).toBe(true);
  });

  it.each([
    ['points are selected', { selection: [1, 2] }],
    [
      'a view was added and removed again',
      { dataset: { ...state.dataset, 3: undefined } },
    ],
    [
      'the list of data sources is loaded',
      { dataSources: { ...state.dataSources, items: [{ id: 'a' }] } },
    ],
    [
      'the views only become movable',
      {
        views: [
          view('1', 5, { x: 0, y: 0, w: 400, h: 300 }),
          view('2', 5, { x: 400, y: 0, w: 400, h: 300 }),
        ],
      },
    ],
    ['the user cannot save', { views: [], userInfo: { isLoggedIn: false } }],
  ])('is false when %s', (_, changes) => {
    expect(after(changes)).toBe(false);
  });

  it('is true for a new workspace once it has a view', () => {
    const empty = { ...state, savedContents: null, colorTags: [], views: [] };
    expect(hasUnsavedChanges(empty)).toBe(false);
    expect(hasUnsavedChanges({ ...empty, views: state.views })).toBe(true);
  });
});
