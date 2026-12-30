import { expect, it, vi } from 'vitest';
import NodeGraphView from './NodeGraphView';

it('saves the links with the data source they were made from', () => {
  const updateView = vi.fn();
  const view = new NodeGraphView({
    id: '1',
    view: { settings: {} },
    updateView,
    colorTags: [],
    dataset: { main: { data: [{ from: 'Pt', to: 'Ni', weight: 2 }] } },
    selectedDataSource: 'a',
  });
  view.handleSubmit({
    sourceNodeColumn: 'from',
    targetNodeColumn: 'to',
    linkWeightColumn: 'weight',
  });
  expect(updateView).toHaveBeenCalledWith(
    '1',
    expect.objectContaining({
      data: { linkList: [{ sn: 'Pt', tn: 'Ni', lw: 2 }], dataSource: 'a' },
    })
  );
});
