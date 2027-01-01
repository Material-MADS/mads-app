import React from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import ClassificationView from './ClassificationView';
import DescriptorsView from './DescriptorsView';
import GaussianProcessView from './GaussianProcessView';
import LineView from './LineView';
import MLPView from './MLPView';
import OptimizerClassificationView from './OptimizerClassificationView';
import OptimizerView from './OptimizerView';
import RegressionView from './RegressionView';
import RFFeatureView from './RFFeatureView';

// The settings form of a view, with the values that the user submits.
const form = vi.hoisted(() => ({}));
const mocks = vi.hoisted(() => ({
  chart: () => ({ default: () => null }),
  form: async () => {
    const { Component } = await import('react');
    return {
      default: class Form extends Component {
        submit() {
          if (form.values) this.props.onSubmit(form.values);
        }

        render() {
          form.props = this.props;
          return <p>The settings</p>;
        }
      },
    };
  },
}));

// Its CommonJS files do not load here. Like the real one, it throws an error
// for a column that is not in the data.
vi.mock('pandas-js', () => ({
  DataFrame: class {
    constructor(rows) {
      this.rows = rows;
    }

    get(name) {
      const names = [].concat(name);
      if (names.some((n) => !(n in this.rows[0])))
        throw new Error(`KeyError: ${name}`);
      const values = this.rows.map((row) => row[name]);
      return { values: { toArray: () => values } };
    }
  },
}));
vi.mock('../VisComponents/BarVis', mocks.chart);
vi.mock('../VisComponents/ClassificationVis', mocks.chart);
vi.mock('../VisComponents/DescriptorsVis', mocks.chart);
vi.mock('../VisComponents/GaussianProcessVis', mocks.chart);
vi.mock('../VisComponents/LineChartVis', mocks.chart);
vi.mock('../VisComponents/MLPVis', mocks.chart);
vi.mock('../VisComponents/OptimizerClassificationVis', mocks.chart);
vi.mock('../VisComponents/OptimizerVis', mocks.chart);
vi.mock('../VisComponents/RegressionVis', mocks.chart);
vi.mock('../VisComponents/QuadBarChartVis', mocks.chart);
vi.mock('./ClassificationForm', mocks.form);
vi.mock('./DescriptorsForm', mocks.form);
vi.mock('./GaussianProcessForm', mocks.form);
vi.mock('./LineForm', mocks.form);
vi.mock('./MLPForm', mocks.form);
vi.mock('./OptimizerClassificationForm', mocks.form);
vi.mock('./OptimizerForm', mocks.form);
vi.mock('./RegressionForm', mocks.form);
vi.mock('./RFFeatureForm', mocks.form);

const main = {
  schema: { fields: [{ name: 'a' }, { name: 'b' }] },
  data: [{ a: 1, b: 2 }],
};
const settings = () => ({
  featureColumns: ['a'],
  targetColumn: 'b',
  mappings: {},
  options: { title: 'Mine', extent: { width: 400, height: 400 } },
});

let actions;
const open = (View) => {
  render(
    <View
      id="1"
      view={{ id: '1', name: 'View', settings: settings(), properties: {} }}
      dataset={{ main, 1: { d1: {}, d2: {} } }}
      selection={[]}
      colorTags={[]}
      customButtons={[]}
      devInfo={[]}
      devStage="Stable Release"
      description=""
      actions={actions}
      updateView={vi.fn()}
    />
  );
  fireEvent.click(document.querySelector('.configure.icon').closest('button'));
};
const submit = (values) => {
  form.values = { ...settings(), ...values };
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
};
const isOpen = () => screen.queryByText('The settings') !== null;

beforeEach(() => {
  actions = {
    showMessage: vi.fn(),
    sendRequestViewUpdate: vi.fn(),
    saveModel: vi.fn(),
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const views = [
  ['Regression', RegressionView],
  ['Classification', ClassificationView],
  ['MLP', MLPView],
  ['Optimizer', OptimizerView],
  ['Optimizer (classification)', OptimizerClassificationView],
  ['Descriptors', DescriptorsView],
  ['Gaussian process', GaussianProcessView, [{ column: 'a' }]],
  ['Feature importance', RFFeatureView],
];

it.each(views)(
  '%s names the column that the data source lacks, and keeps the settings open',
  (_, View, featureColumns = ['a']) => {
    open(View);
    submit({ featureColumns, targetColumn: 'gone' });
    expect(actions.sendRequestViewUpdate).not.toHaveBeenCalled();
    expect(actions.showMessage).toHaveBeenCalledTimes(1);
    expect(actions.showMessage.mock.calls[0][0].content).toContain('"gone"');
    expect(isOpen()).toBe(true);
  }
);

it('keeps the settings open when the form finds a field that is wrong', () => {
  open(ClassificationView);
  // The form does not pass its values on then.
  form.values = undefined;
  fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
  expect(actions.sendRequestViewUpdate).not.toHaveBeenCalled();
  expect(isOpen()).toBe(true);
});

it.each(views)(
  '%s is calculated when the columns are there',
  (_, View, featureColumns = ['a']) => {
    open(View);
    submit({ featureColumns });
    expect(actions.showMessage).not.toHaveBeenCalled();
    expect(actions.sendRequestViewUpdate).toHaveBeenCalledTimes(1);
    expect(isOpen()).toBe(false);
  }
);

it.each([
  ['Optimizer', OptimizerView],
  ['Optimizer (classification)', OptimizerClassificationView],
  ['Descriptors', DescriptorsView],
])('%s checks the column of the solvent', (_, View) => {
  open(View);
  submit({ solventColumn: 'gone' });
  expect(actions.showMessage.mock.calls[0][0].content).toContain('"gone"');
  expect(isOpen()).toBe(true);
});

it('tells when the settings fail in another way', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  open(LineView);
  submit({ mappings: { xData: 'a', yData: ['gone'] } });
  expect(actions.showMessage).toHaveBeenCalledTimes(1);
  expect(console.error).toHaveBeenCalled();
  expect(isOpen()).toBe(true);
});

it.each([
  ['Regression', RegressionView],
  ['Classification', ClassificationView],
  ['MLP', MLPView],
])('%s saves no model without its column', (_, View) => {
  open(View);
  form.values = settings();
  form.props.onModelSave('first', false);
  expect(actions.saveModel).toHaveBeenCalledTimes(1);

  form.values = { ...settings(), targetColumn: 'gone' };
  form.props.onModelSave('second', false);
  expect(actions.saveModel).toHaveBeenCalledTimes(1);
  expect(actions.showMessage).toHaveBeenCalledTimes(1);
});
