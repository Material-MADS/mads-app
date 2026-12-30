import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import Viva from 'vivagraphjs';
import { DATASOURCES_SUCCESS, selectDataSource } from '../../actions';
import { dataSources } from '../../reducers';
import NodeGraph from './NodeGraphVis';

const data = { linkList: [{ sn: 'Pt', tn: 'Ni', lw: 1 }], dataSource: 'a' };
const options = {
  title: 'Graph',
  extent: { width: 300, height: 300 },
  links: { baseLength: 10, minLength: 1 },
  graphLayout: {},
  nodes: {},
};

describe('NodeGraph', () => {
  let store;
  let drawn;

  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has no WebGL: keep the graphs, do not draw them.
    drawn = [];
    const View = Viva.Graph.View;
    vi.spyOn(View, 'webglGraphics').mockImplementation(() => ({
      node: () => {},
      link: () => {},
      getNodeUI: () => ({}),
    }));
    vi.spyOn(View, 'renderer').mockImplementation((graph) => {
      drawn.push(graph);
      return { run: () => {}, rerender: () => {}, getGraphics: () => ({}) };
    });
    vi.spyOn(Viva.Graph, 'webglInputEvents').mockImplementation(() => ({
      mouseEnter: () => {},
      mouseLeave: () => {},
      click: () => {},
      dblClick: () => {},
    }));
    store = createStore(combineReducers({ dataSources }));
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  const select = (id) =>
    act(() => {
      store.dispatch(selectDataSource(id));
    });
  const receive = () =>
    act(() => {
      store.dispatch({
        type: DATASOURCES_SUCCESS,
        dataSources: [
          { id: 'a', name: 'Alloys' },
          { id: 'b', name: 'Catalysts' },
        ],
      });
    });
  const wait = () =>
    act(() => {
      vi.runAllTimers();
    });
  const chart = (props) => (
    <Provider store={store}>
      <NodeGraph id="v1" data={data} options={options} {...props} />
    </Provider>
  );
  const show = () => render(chart());
  const nodes = () => {
    const ids = [];
    drawn[drawn.length - 1].forEachNode((node) => {
      ids.push(node.id);
    });
    return ids;
  };

  it('draws the links of the data', () => {
    receive();
    select('a');
    const { container } = show();
    wait();
    expect(nodes()).toEqual(['Pt', 'Ni']);
    expect(container.textContent).toContain("Node Graph for 'Alloys' data");
  });

  it('names the data source also when the list arrives later', () => {
    select('a');
    const { container } = show();
    receive();
    wait();
    expect(nodes()).toEqual(['Pt', 'Ni']);
    expect(container.textContent).toContain("Node Graph for 'Alloys' data");
  });

  it('names the data source also when the list arrives much later', () => {
    select('a');
    const { container } = show();
    wait();
    receive();
    wait();
    expect(container.textContent).toContain("Node Graph for 'Alloys' data");
  });

  it('does not show the old links when it is drawn again after that', () => {
    receive();
    select('a');
    const { container, rerender } = show();
    wait();
    select('b');
    const resized = { ...options, extent: { width: 400, height: 300 } };
    rerender(chart({ options: resized }));
    wait();
    expect(nodes()).toHaveLength(9);
    expect(container.textContent).not.toContain('Node Graph for');

    // The user makes the chart again, from the new data.
    const linkList = [{ sn: 'Fe', tn: 'Co', lw: 1 }];
    rerender(chart({ data: { linkList, dataSource: 'b' } }));
    wait();
    expect(nodes()).toEqual(['Fe', 'Co']);
    expect(container.textContent).toContain("Node Graph for 'Catalysts' data");
  });

  it('listens to the Shift key only while it is shown', () => {
    const errors = vi.fn();
    window.addEventListener('error', errors);
    const added = vi.spyOn(document, 'addEventListener');
    const { rerender, unmount } = show();
    rerender(chart({ options: { ...options } }));
    const listeners = added.mock.calls
      .filter(([type]) => type === 'keydown')
      .map(([, , settings]) => settings?.signal?.aborted);
    expect(listeners).toEqual([true, false]);
    unmount();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }));
    window.removeEventListener('error', errors);
    expect(errors).not.toHaveBeenCalled();
  });

  it('shows the sample graph after the user selects other data', () => {
    receive();
    select('a');
    const { container } = show();
    wait();
    select('b');
    wait();
    expect(nodes()).toHaveLength(9);
    expect(nodes()).not.toContain('Pt');
    expect(container.textContent).not.toContain('Node Graph for');
  });

  it('shows the graph again when the user selects its data again', () => {
    receive();
    select('a');
    const { container } = show();
    wait();
    select('b');
    wait();
    select('a');
    wait();
    expect(nodes()).toEqual(['Pt', 'Ni']);
    expect(container.textContent).toContain("Node Graph for 'Alloys' data");
  });

  it('starts with the sample graph if other data is selected', () => {
    receive();
    select('b');
    const { container } = show();
    wait();
    expect(nodes()).toHaveLength(9);
    expect(container.textContent).not.toContain('Node Graph for');
  });

  it('shows links that do not say where they are from', () => {
    receive();
    select('b');
    show();
    wait();
    cleanup();
    render(chart({ data: { linkList: data.linkList } }));
    wait();
    expect(nodes()).toEqual(['Pt', 'Ni']);
  });

  it('keeps the title of the sample graph if the data changes at once', () => {
    receive();
    select('a');
    const { container } = show();
    select('b');
    wait();
    expect(container.textContent).not.toContain('Node Graph for');
  });

  it('ends the selection when it is removed while Shift is held', () => {
    const release = vi.fn();
    const chain = { onStart: () => {}, onDrag: () => {}, onStop: () => {} };
    vi.spyOn(Viva.Graph.Utils, 'dragndrop').mockReturnValue({
      ...chain,
      release,
    });
    const { unmount } = show();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }));
    expect(release).not.toHaveBeenCalled();
    unmount();
    expect(release).toHaveBeenCalledOnce();
  });

  it('does not draw after it was removed', () => {
    receive();
    select('a');
    const { unmount } = show();
    wait();
    select('b');
    const before = drawn.length;
    unmount();
    wait();
    expect(drawn).toHaveLength(before);
  });
});
