/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: This is the Storybook test displays for the React Component for the Visualization
//              View of the 'Table' module
// ------------------------------------------------------------------------------------------------
// Notes: 'Table' is a visualization component that displays a classic Table, rendered with the
//        Bokeh library.
// ------------------------------------------------------------------------------------------------
// References: React & storybook Libs, Table VizComp and ColorTag. External sample data.
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React from 'react';
import { action } from 'storybook/actions';

import Table from './TableVis';
import ColorTag from '../../models/ColorTag';

import data from './testdata/data-ex';
import bData from './testdata/response-ex';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Adding the various stories configured above to the storybook environment.
//-------------------------------------------------------------------------------------------------
export default {
  title: 'Table',
};

export const EmptyTable = {
  name: 'empty table',
  render: () => <Table />,
};

export const WithData = {
  name: 'with data',
  render: () => (
    <Table data={data} onSelectedIndicesChange={action('selected_change')} />
  ),
};

export const WithBiggerData = {
  name: 'with bigger data',
  render: () => (
    <Table
      data={bData.data}
      onSelectedIndicesChange={action('selected_change')}
    />
  ),
};

export const WithSelection = {
  name: 'with selection',
  render: () => (
    <Table
      data={bData.data}
      selectedIndices={[0, 1, 2]}
      onSelectedIndicesChange={action('selected_change')}
    />
  ),
};

export const WithExtent = {
  name: 'with extent',
  render: () => (
    <Table
      data={bData.data}
      options={{ extent: { width: 400, height: 400 } }}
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
    return <Table data={bData.data} colorTags={[cTag]} />;
  },
};

export const WithColumns = {
  name: 'with columns',
  render: () => (
    <Table
      data={bData.data}
      columns={['Formation Energy (eV)', 'Band Gap (eV)', 'Volume']}
    />
  ),
};
//-------------------------------------------------------------------------------------------------
