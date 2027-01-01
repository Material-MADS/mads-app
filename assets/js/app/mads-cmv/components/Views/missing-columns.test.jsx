import React from 'react';
import { cleanup, fireEvent, render } from '@testing-library/react';
import { cloneDeep } from 'lodash';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import BarView from './BarView';
import CatalystGeneView from './CatalystGeneView';
import ClassificationView from './ClassificationView';
import ClusteringView from './ClusteringView';
import FeatureAssignmentView from './FeatureAssignmentView';
import FeatureEngineeringView from './FeatureEngineeringView';
import HeatMapView from './HeatMapView';
import HistView from './HistView';
import MonteCatView from './MonteCatView';
import NodeGraphView from './NodeGraphView';
import PieView from './PieView';
import RegressionView from './RegressionView';
import Scatter3DView from './Scatter3DView';
import ScatterView from './ScatterView';
import GaussianProcessView from './GaussianProcessView';
import OptimizerView from './OptimizerView';
import OptimizerClassificationView from './OptimizerClassificationView';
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
vi.mock('../VisComponents/BarVis', mocks.chart);
vi.mock('../VisComponents/CatalystGeneVis', mocks.chart);
vi.mock('../VisComponents/FeatureAssignmentVis', mocks.chart);
vi.mock('../VisComponents/FeatureEngineeringVis', mocks.chart);
vi.mock('../VisComponents/MonteCatVis', mocks.chart);
vi.mock('../VisComponents/NodeGraphVis', mocks.chart);
vi.mock('../VisComponents/ClassificationVis', mocks.chart);
vi.mock('../VisComponents/ClusteringVis', mocks.chart);
vi.mock('../VisComponents/QuadBarChartVis', mocks.chart);
vi.mock('../VisComponents/PieChartVis', mocks.chart);
vi.mock('../VisComponents/RegressionVis', mocks.chart);
vi.mock('../VisComponents/Scatter3DVis', mocks.chart);
vi.mock('../VisComponents/ScatterVis', mocks.chart);
vi.mock('../VisComponents/GaussianProcessVis', mocks.chart);
vi.mock('../VisComponents/OptimizerVis', mocks.chart);
vi.mock('../VisComponents/OptimizerClassificationVis', mocks.chart);
vi.mock('./BarForm', mocks.form);
vi.mock('./CatalystGeneForm', mocks.form);
vi.mock('./FeatureAssignmentForm', mocks.form);
vi.mock('./FeatureEngineeringForm', mocks.form);
vi.mock('./MonteCatForm', mocks.form);
vi.mock('./NodeGraphForm', mocks.form);
vi.mock('./ClassificationForm', mocks.form);
vi.mock('./ClusteringForm', mocks.form);
vi.mock('./HeatMapForm', mocks.form);
vi.mock('./HistForm', mocks.form);
vi.mock('./PieForm', mocks.form);
vi.mock('./RegressionForm', mocks.form);
vi.mock('./Scatter3DForm', mocks.form);
vi.mock('./ScatterForm', mocks.form);
vi.mock('./GaussianProcessForm', mocks.form);
vi.mock('./OptimizerForm', mocks.form);
vi.mock('./OptimizerClassificationForm', mocks.form);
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
const all = source('a', 'b', 'c', 'd');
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

// Why the selection in the settings is empty.
const notice = () =>
  document.querySelector('.ui.modal .ui.warning.message')?.textContent;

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
    expect(notice()).toContain('The data source has no column');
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

// The charts and the forms of these views clear what they get.
it.each([
  ['scatter', ScatterView, { mappings: { x: 'a', y: 'b' } }],
  ['bar', BarView, { mappings: { dimension: 'a', measures: ['b'] }, data: {} }],
  [
    'transposed bar',
    BarView,
    {
      // The dimension is the name of the group, not a column.
      mappings: { dimension: 'group', measures: ['1'] },
      transpose: { transposeEnabled: true, transposeSplitColumn: 'a' },
      data: {},
    },
  ],
  ['heat map', HeatMapView, { xData: 'a', yData: 'b', heatVal: 'b', data: {} }],
  ['pie', PieView, { targetColumn: 'a' }],
  ['histogram', HistView, { targetColumns: ['a'] }],
  ['clustering', ClusteringView, { featureColumns: ['a'], mappings: {} }],
  ...[
    { x: 'a', y: 'c' },
    { x: 'c', y: 'a' },
  ].map((mappings) => [
    'clustering (scatter plot)',
    ClusteringView,
    { visType: 'Scatter Plot', featureColumns: ['c'], mappings },
  ]),
  ['3D scatter', Scatter3DView, { targetColumn: 'a', mappings: {} }],
  ['regression', RegressionView, { targetColumn: 'a', mappings: { x: 'a' } }],
  [
    'classification',
    ClassificationView,
    { targetColumn: 'a', mappings: { x: 'a', y: 'a--predicted' } },
  ],
  ['Gaussian process', GaussianProcessView, { targetColumn: 'a' }],
  ['optimizer', OptimizerView, { targetColumn: 'a' }],
  [
    'optimizer (classification)',
    OptimizerClassificationView,
    { targetColumn: 'a' },
  ],
  [
    'node graph (source)',
    NodeGraphView,
    { sourceNodeColumn: 'a', targetNodeColumn: 'c' },
  ],
  [
    'node graph (target)',
    NodeGraphView,
    { sourceNodeColumn: 'c', targetNodeColumn: 'a' },
  ],
  // Their forms clear all columns when one of them is missing.
  ['histogram (two columns)', HistView, { targetColumns: ['c', 'a'] }],
  ...[
    { catalyst: ['c', 'a'], targetColumns: [], compositionColumns: [] },
    { catalyst: ['c'], targetColumns: ['a'], compositionColumns: [] },
    { catalyst: ['c'], targetColumns: [], compositionColumns: ['a'] },
  ].map((settings) => [
    'feature assignment',
    FeatureAssignmentView,
    { conversionMethod: 'Weighted Average (Format B)', ...settings },
  ]),
  ['catalyst gene', CatalystGeneView, { featureColumns: ['c', 'a'] }],
  [
    'feature engineering (descriptors)',
    FeatureEngineeringView,
    {
      selectedDataSource: 'Data Management',
      descriptorColumns: ['c', 'a'],
      targetColumns: ['d'],
    },
  ],
  [
    'feature engineering (targets)',
    FeatureEngineeringView,
    {
      selectedDataSource: 'Data Management',
      descriptorColumns: ['c'],
      targetColumns: ['d', 'a'],
    },
  ],
  [
    'Monte Carlo',
    MonteCatView,
    { selectedDataSource: 'Data Management', targetColumn: 'a' },
  ],
])(
  'the chart and the form of a %s view get a copy of the settings without its columns',
  (_, View, { transpose, ...ownSettings }) => {
    const settings = {
      ...ownSettings,
      options: { title: 'Mine', extent, ...transpose },
    };
    const view = viewWith(settings);
    const { container, rerender } = render(element(View, view, all));
    expect(got.chart.options).toBe(view.settings.options);

    rerender(element(View, view, other));
    fireEvent.click(container.querySelector('button:has(i.configure)'));
    expect(got.chart.options).not.toBe(view.settings.options);
    expect(got.chart.options.extent).toEqual(extent);
    if (settings.mappings)
      expect(got.chart.mappings).not.toBe(view.settings.mappings);
    expect(got.form).not.toBe(view.settings);
    expect(view.settings).toEqual(settings);
    expect(notice()).toContain('The data source has no column "a"');

    rerender(element(View, view, all));
    expect(notice()).toBeUndefined();
  }
);

// Their default options name columns that the user never selected.
it.each([
  [Scatter3DView, { axisTitles: ['x', 'y', 'z'], extent }],
  [GapMinderView, { requiredFields: ['year', 'country'], extent }],
])('the settings of a new view miss no columns', (View, defaultOptions) => {
  const view = viewWith({ options: defaultOptions });
  const { container } = render(element(View, view, other, { defaultOptions }));
  fireEvent.click(container.querySelector('button:has(i.configure)'));
  expect(notice()).toBeUndefined();
});

it('a selected column with the name of a default one is missed', () => {
  const view = viewWith({
    options: { axisTitles: ['x', 'temperature', 'yield'], extent },
  });
  const defaultOptions = { axisTitles: ['x', 'y', 'z'], extent };
  const { container } = render(
    element(Scatter3DView, view, other, { defaultOptions })
  );
  fireEvent.click(container.querySelector('button:has(i.configure)'));
  expect(notice()).toContain(
    'The data source has no column "x", "temperature", "yield".'
  );
});

it('a submitted view with the default options misses its columns', () => {
  const defaultOptions = { requiredFields: ['year', 'country'], extent };
  const view = viewWith({ options: defaultOptions, data: { data: own.data } });
  const { container } = render(
    element(GapMinderView, view, other, { defaultOptions })
  );
  fireEvent.click(container.querySelector('button:has(i.configure)'));
  expect(notice()).toContain('The data source has no column "year".');
});

it('the settings name each missing column once', () => {
  const settings = {
    selectedDataSource: 'Data Management',
    descriptorColumns: ['a', 'c', 'b'],
    targetColumns: ['a'],
    options: { extent },
  };
  const { container } = render(
    element(FeatureEngineeringView, viewWith(settings), other)
  );
  fireEvent.click(container.querySelector('button:has(i.configure)'));
  expect(notice()).toContain('The data source has no column "a", "b".');
});

// One column is missing, and the others are there.
const scatter3D = { options: { axisTitles: ['c', 'd', 'c'] } };
const pca = {
  method: 'PCA',
  featureColumns: ['c', 'd', 'a'],
  targetColumn: 'd',
  options: { axisTitles: ['PC 1', 'PC 2', 'PC 3'] },
};
const transposed = {
  mappings: { dimension: 'group', measures: ['1'] },
  options: {
    transposeEnabled: true,
    transposeSplitColumn: 'c',
    transposeGroup: ['d', 'a'],
  },
};
const violin = (options) => ({ options: { numDataAxis: 'c', ...options } });
it.each([
  ['scatter (y)', ScatterView, { mappings: { x: 'c', y: 'a' } }],
  [
    'scatter (color)',
    ScatterView,
    { mappings: { x: 'c', y: 'd', color: 'a' } },
  ],
  ['bar', BarView, { mappings: { dimension: 'c', measures: ['d', 'a'] } }],
  ['transposed bar', BarView, transposed],
  ['line', LineView, { mappings: { xData: 'c', yData: ['d', 'a'] } }],
  ['heat map (y)', HeatMapView, { xData: 'c', yData: 'a', heatVal: 'd' }],
  ['heat map (color)', HeatMapView, { xData: 'c', yData: 'd', heatVal: 'a' }],
  ['violin (category)', ViolinPlotView, violin({ category: 'a' })],
  [
    'violin (group)',
    ViolinPlotView,
    violin({ category: 'd', groupCol: 'a', splitEnabled: true }),
  ],
  ...[1, 2].map((axis) => [
    `3D scatter (axis ${axis})`,
    Scatter3DView,
    { options: { axisTitles: ['c', 'd', 'c'].with(axis, 'a') } },
  ]),
  [
    '3D scatter (color)',
    Scatter3DView,
    { ...scatter3D, colorAssignmentEnabled: true, mappings: { color: 'a' } },
  ],
  [
    '3D scatter (size)',
    Scatter3DView,
    { ...scatter3D, sizeAssignmentEnabled: true, mappings: { size: 'a' } },
  ],
])('a %s view is empty while one of its columns is missing', (_, View, own) => {
  const settings = {
    data: { c: [1] },
    ...own,
    options: { title: 'Mine', extent, ...own.options },
  };
  const view = viewWith(settings);
  const { container, rerender } = render(element(View, view, all));
  fireEvent.click(container.querySelector('button:has(i.configure)'));
  expect(notice()).toBeUndefined();

  rerender(element(View, view, other));
  expect(notice()).toContain('The data source has no column "a".');
  expect(got.chart.options.extent).toEqual(extent);
  // Nothing is left that the user cannot see and remove in the form.
  const { data, ...shown } = got.form;
  expect(JSON.stringify(shown)).not.toContain('"a"');
});

it.each([
  ['PCA features', Scatter3DView, pca],
  [
    '3D scatter colors that are turned off',
    Scatter3DView,
    { ...scatter3D, mappings: { color: 'a', size: 'a' } },
  ],
  [
    'violin categories that are not used',
    ViolinPlotView,
    violin({ category: 'noneAtAll', groupCol: 'a' }),
  ],
  [
    'a violin without a group',
    ViolinPlotView,
    violin({ category: 'd', groupCol: 'noneAtAll' }),
  ],
])('%s do not have to be in the data source', (_, View, own) => {
  const view = viewWith({ ...own, options: { extent, ...own.options } });
  render(element(View, view, other));
  expect(got.chart.options).toBe(view.settings.options);
});

// Older saved views have a single column where there is a list now.
it.each([
  [LineView, (column) => ({ xData: 'c', yData: column })],
  [BarView, (column) => ({ dimension: 'c', measures: column })],
])('a single column is read as one', (View, mappingsFor) => {
  const shownWith = (column) => {
    const view = viewWith({
      mappings: mappingsFor(column),
      options: { extent },
    });
    const { unmount } = render(element(View, view, source('c', 'yield')));
    const isShown = got.chart.options === view.settings.options;
    unmount();
    return isShown;
  };
  expect(shownWith('yield')).toBe(true);
  expect(shownWith('gone')).toBe(false);
});

it('a bar chart of clusters does not need the columns of the scatter plot', () => {
  const view = viewWith({
    visType: 'Bar Chart',
    featureColumns: ['c'],
    mappings: { x: 'a', y: 'a' },
    options: { extent },
  });
  const { container } = render(element(ClusteringView, view, other));
  expect(got.chart.options).toBe(view.settings.options);
  fireEvent.click(container.querySelector('button:has(i.configure)'));
  expect(notice()).toBeUndefined();
});

it('a classification view without options is shown empty', () => {
  const settings = { targetColumn: 'a', mappings: { x: 'a' } };
  const view = viewWith(settings);
  render(element(ClassificationView, view, other));
  expect(got.chart.mappings).toEqual({ x: '', y: '' });
  // The chart has its own default options.
  expect(got.chart.options).toBeUndefined();
  expect(view.settings).toEqual(settings);
});

it.each([
  [
    FeatureEngineeringView,
    {
      selectedDataSource: 'Feature Assignment Component',
      descriptorColumns: ['x'],
      targetColumns: ['y'],
    },
  ],
  [
    MonteCatView,
    { selectedDataSource: 'Feature Engineering Component', targetColumn: 'x' },
  ],
])(
  'the columns of another view are not looked for in the data source',
  (View, settings) => {
    const view = viewWith({ ...settings, options: { extent } });
    render(element(View, view, own));
    expect(got.chart.options).toBe(view.settings.options);
  }
);

it('the form gets a new copy for each data source', () => {
  // The form clears the column that this one lacks, but another one has it.
  const view = viewWith({
    selectedDataSource: 'Data Management',
    descriptorColumns: ['a'],
    targetColumns: ['c'],
    options: { extent },
  });
  const { container, rerender } = render(
    element(FeatureEngineeringView, view, source('d'))
  );
  fireEvent.click(container.querySelector('button:has(i.configure)'));
  got.form.descriptorColumns = [];
  rerender(element(FeatureEngineeringView, view, source('a')));
  expect(got.form.descriptorColumns).toEqual(['a']);
});
