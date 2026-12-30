import { describe, expect, it } from 'vitest';
import { nameDataSourceOfGraphs } from './workspace';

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
