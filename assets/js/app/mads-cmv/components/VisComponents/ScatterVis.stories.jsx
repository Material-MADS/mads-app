/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: This is the Storybook test displays for the React Component for the Visualization
//              View of the 'BarChart' module
// ------------------------------------------------------------------------------------------------
// Notes: 'BarChart' is a visualization component that displays a classic bar chart in numerous
//        ways based on a range of available properties, and is rendered with the help of the
//        Bokeh-Charts library.
// ------------------------------------------------------------------------------------------------
// References: React & storybook Libs, Scatter VizComp and ColorTag. Various TestData
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
import React from 'react';
import { action } from 'storybook/actions';

import Scatter from './ScatterVis';
import ColorTag from '../../models/ColorTag';

import data from './testdata/data-ex';
import bData from './testdata/response-ex';
import data2 from './testdata/chem';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Available VizComp setups/configs for this specific VizComp to be displayed inside storybook
// environment.
//-------------------------------------------------------------------------------------------------

// 'with bigger data'
//=========================================
export function getScatterDataPack() {
  const data = bData.data;
  const mappings = {
    x: 'Formation Energy (eV)',
    y: 'Band Gap (eV)',
  };
  const onSelectedIndicesChange = action('selected_change');

  return { data, mappings, onSelectedIndicesChange };
}
const SDPack = getScatterDataPack();

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Adding the various stories configured above to the storybook environment.
//-------------------------------------------------------------------------------------------------
export default {
  title: 'Scatter',
  // The data for the stories of CustomVC
  excludeStories: /^get/,
};

export const EmptyScatterPlot = {
  name: 'empty scatter plot',
  render: () => <Scatter />,
};

export const WithData = {
  name: 'with data',
  render: () => {
    const cTag = new ColorTag({
      color: 'red',
      itemIndices: [0, 10],
    });
    return (
      <Scatter
        data={data}
        mappings={{
          x: 'Formation Energy (eV)',
          y: 'Band Gap (eV)',
        }}
        onSelectedIndicesChange={action('selected_change')}
        colorTags={[cTag]}
      />
    );
  },
};

export const WithBiggerData = {
  name: 'with bigger data',
  render: () => (
    <Scatter
      data={SDPack.data}
      mappings={SDPack.mappings}
      onSelectedIndicesChange={SDPack.onSelectedIndicesChange}
    />
  ),
};

export const WithSelection = {
  name: 'with selection',
  render: () => (
    <Scatter
      data={bData.data}
      mappings={{
        x: 'Formation Energy (eV)',
        y: 'Band Gap (eV)',
      }}
      selectedIndices={[0, 1, 2]}
      onSelectedIndicesChange={action('selected_change')}
    />
  ),
};

export const WithExtent = {
  name: 'with extent',
  render: () => (
    <Scatter
      data={bData.data}
      mappings={{
        x: 'Formation Energy (eV)',
        y: 'Band Gap (eV)',
      }}
      options={{ extent: { width: 800, height: 400 } }}
      onSelectedIndicesChange={action('selected_change')}
    />
  ),
};

export const WithColorTags = {
  name: 'with ColorTags',
  render: () => {
    const cTag = new ColorTag({
      color: 'red',
      itemIndices: [49, 16, 45, 47, 20, 11, 4, 13, 12, 14, 38, 27, 23, 51, 33],
    });
    return (
      <Scatter
        data={bData.data}
        mappings={{
          x: 'Formation Energy (eV)',
          y: 'Band Gap (eV)',
        }}
        options={{ extent: { width: 400, height: 400 } }}
        colorTags={[cTag]}
      />
    );
  },
};

export const WithColorColumn = {
  name: 'with color column',
  render: () => (
    <Scatter
      data={bData.data}
      mappings={{
        x: 'Formation Energy (eV)',
        y: 'Band Gap (eV)',
        color: 'Band Gap (eV)',
      }}
      options={{ extent: { width: 400, height: 400 } }}
    />
  ),
};

export const WithColorColumn2 = {
  name: 'with color column 2',
  render: () => (
    <Scatter
      data={data2.data}
      mappings={{
        x: 'CH4-Conversion%',
        y: 'C2-selectivity',
        color: 'C2-yield',
      }}
      options={{ extent: { width: 400, height: 400 } }}
    />
  ),
};
//-------------------------------------------------------------------------------------------------
