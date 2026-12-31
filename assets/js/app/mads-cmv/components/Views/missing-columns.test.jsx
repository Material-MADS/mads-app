import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { cloneDeep } from 'lodash';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import GapMinderView from './GapMinderView';
import LineView from './LineView';
import PairwiseCorrelationView from './PairwiseCorrelationView';
import ViolinPlotView from './ViolinPlotView';

// What the chart and the settings form of a view got last.
const got = vi.hoisted(() => ({}));
const mocks = vi.hoisted(() => ({
  chart: () => ({
    default: (props) => {
      got.chart = props;
      return null;
    },
  }),
  form: () => ({
    default: (props) => {
      got.form = props.initialValues;
      // The forms write into their values, for example to clear a column.
      if (props.initialValues.mappings) props.initialValues.mappings.xData = '';
      props.initialValues.options.title = 'written by the form';
      return null;
    },
  }),
}));

// Its CommonJS files do not load here.
vi.mock('pandas-js', () => ({ DataFrame: class {} }));
vi.mock('../VisComponents/LineChartVis', mocks.chart);
vi.mock('../VisComponents/GapMinderVis', mocks.chart);
vi.mock('../VisComponents/ViolinPlotVis', mocks.chart);
vi.mock('../VisComponents/HeatMapVis', mocks.chart);
vi.mock('./LineForm', mocks.form);
vi.mock('./GapMinderForm', mocks.form);
vi.mock('./ViolinPlotForm', mocks.form);
vi.mock('./PairwiseCorrelationForm', mocks.form);

const source = (...columns) => ({
  schema: { fields: columns.map((name) => ({ name })) },
  data: [Object.fromEntries(columns.map((name) => [name, 1]))],
});
const own = source('year', 'country', 'a', 'b');
const other = source('c', 'd');
const extent = { width: 510, height: 310 };
const correlations = { xData: ['a'], yData: ['b'], heatVal: [1] };

const cases = [
  [
    'line',
    LineView,
    {
      mappings: { xData: 'a', yData: ['b'] },
      options: { title: 'Mine', colorMap: 'Magma', extent },
      data: { a: [1], b: [1] },
    },
  ],
  [
    'GapMinder',
    GapMinderView,
    {
      options: { requiredFields: ['year', 'country'], title: 'Mine', extent },
      data: { data: own.data },
    },
  ],
  [
    'violin',
    ViolinPlotView,
    {
      options: { numDataAxis: 'a', title: 'Mine', extent },
      data: { data: own.data },
    },
  ],
  [
    'pairwise correlation',
    PairwiseCorrelationView,
    {
      featureColumns: ['b', 'a'],
      selectAllColumns: true,
      options: { title: 'Mine', x_range: ['a', 'b'], extent },
    },
  ],
];

const element = (View, view, main, props = {}) => (
  <View
    id="1"
    view={view}
    dataset={{ main, 1: correlations }}
    selection={[]}
    colorTags={[]}
    customButtons={[]}
    devInfo={[]}
    devStage="Stable Release"
    description=""
    actions={{ showMessage: vi.fn(), sendRequestViewUpdate: vi.fn() }}
    updateView={vi.fn()}
    {...props}
  />
);
const viewWith = (settings) => ({
  id: '1',
  name: 'View',
  settings: cloneDeep(settings),
});

beforeEach(() => {
  delete got.chart;
  delete got.form;
});
afterEach(cleanup);

it.each(cases)(
  'a %s view shows its chart again when its data source is back',
  (_, View, settings) => {
    const view = viewWith(settings);
    const { rerender } = render(element(View, view, own));
    const before = got.chart;
    expect(before.options.title).toBe('Mine');

    rerender(element(View, view, other));
    expect(view.settings).toEqual(settings);

    rerender(element(View, view, own));
    expect(got.chart.options).toEqual(before.options);
    expect(got.chart.data).toEqual(before.data);
  }
);

it.each(cases)(
  'a %s view has an empty chart of the same size without its columns',
  (_, View, settings) => {
    const view = viewWith(settings);
    const { rerender } = render(element(View, view, other));
    const { data, options } = got.chart;
    expect(data.a ?? data.data ?? data.xData).toBeUndefined();
    expect(options.extent).toEqual(extent);

    // The charts are drawn again when they get other options.
    rerender(element(View, view, other));
    expect(got.chart.options).toBe(options);
  }
);

it.each(cases)(
  'the form of a %s view without its columns leaves the settings alone',
  (_, View, settings) => {
    // A copy that is still to be made. Submitting the form makes it.
    const copied = { ...settings, isDupli: true };
    const view = viewWith(copied);
    const { container } = render(element(View, view, other));
    fireEvent.click(container.querySelector('button:has(i.configure)'));
    expect(got.form).toBeDefined();
    expect(got.form.featureColumns ?? []).toEqual([]);
    expect(got.form.options.numDataAxis).toBeUndefined();
    expect(got.form.isDupli).toBe(false);
    expect(view.settings).toEqual(copied);
  }
);

it.each(cases)(
  'a copy of a %s view is made when its columns are there',
  (_, View, settings) => {
    const view = viewWith({ ...settings, isDupli: true });
    const handleSubmit = vi.fn();
    const ref = (instance) => {
      if (instance) instance.handleSubmit = handleSubmit;
    };
    const { rerender } = render(element(View, view, other, { ref }));
    expect(handleSubmit).not.toHaveBeenCalled();
    expect(view.settings).toEqual({ ...settings, isDupli: true });

    rerender(element(View, view, own, { ref }));
    rerender(element(View, view, own, { ref }));
    expect(handleSubmit).toHaveBeenCalledTimes(1);
    expect(view.settings.isDupli).toBe(false);
  }
);

it('two pairwise correlation views do not share their columns', () => {
  // The form drops the columns when all of them are selected.
  const settings = { ...cases[3][2], featureColumns: undefined };
  render(element(PairwiseCorrelationView, viewWith(settings), own));
  expect(got.chart.data).toEqual(correlations);
});
