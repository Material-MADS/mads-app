import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import FeatureAssignment from './FeatureAssignmentVis';
import FeatureEngineering from './FeatureEngineeringVis';
import MonteCat from './MonteCatVis';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const table = { header: ['a', 'b'], data: { 0: [1, 2] } };
const csv = 'a,b\n1,2\n';

// The files that clicks on all enabled buttons "Download" give, as
// [name, content].
const download = () => {
  const files = [];
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
    function save() {
      const content = decodeURIComponent(this.href.split(',')[1]);
      files.push([this.download, content]);
    }
  );
  screen
    .getAllByRole('button', { name: 'Download' })
    .filter((button) => !button.disabled)
    .forEach((button) => fireEvent.click(button));
  return files;
};

it.each([
  ['Simple Average', 'simple_averages.csv'],
  ['Weighted Average (Format A)', 'weighted_average_A'],
  ['Weighted Average (Format B)', 'weighted_average_B'],
])('FeatureAssignment gives the result of %s', (conversionMethod, name) => {
  render(
    <FeatureAssignment
      data={table}
      conversionMethod={conversionMethod}
      options={{}}
      id="1"
    />
  );
  expect(download()).toEqual([[name, csv]]);
});

it('FeatureEngineering gives the result and the base descriptors', () => {
  render(
    <FeatureEngineering
      data={{ ...table, base_descriptors: ['x', 'y'] }}
      options={{}}
      id="1"
    />
  );
  expect(download()).toEqual([
    ['Feature_Engineering', csv],
    ['base_descriptors.csv', 'x,y'],
  ]);
});

it('MonteCat gives the process and the best model', () => {
  render(
    <MonteCat
      data={{ process: table, output: table }}
      machineLearningModel="SVR"
      temperature={5}
      options={{}}
      id="1"
    />
  );
  expect(download()).toEqual([
    ['montecat_process', csv],
    ['SVR_T5', csv],
  ]);
});

it.each([
  [
    'FeatureAssignment',
    () => (
      <FeatureAssignment
        data={table}
        conversionMethod="Simple Average"
        options={{}}
        id="1"
      />
    ),
  ],
  [
    'FeatureEngineering',
    () => (
      <FeatureEngineering
        data={{ ...table, base_descriptors: ['x'] }}
        options={{}}
        id="1"
      />
    ),
  ],
  [
    'MonteCat',
    () => (
      <MonteCat data={{ process: table, output: table }} options={{}} id="1" />
    ),
  ],
])('%s shows the result as a table', async (_, build) => {
  render(build());
  fireEvent.click(
    screen
      .getAllByRole('button', { name: 'View' })
      .find((button) => !button.disabled)
  );
  const rows = (await screen.findAllByRole('row')).map((row) =>
    [...row.cells].map((cell) => `${cell.tagName} ${cell.textContent}`)
  );
  expect(rows).toEqual([
    ['TH #', 'TH a', 'TH b'],
    ['TD 0', 'TD 1', 'TD 2'],
  ]);
});
