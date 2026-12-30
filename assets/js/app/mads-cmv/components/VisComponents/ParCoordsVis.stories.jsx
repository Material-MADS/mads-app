/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: This is the Storybook test displays for the React Component for the Visualization
//              View of the 'ParCoords' module
// ------------------------------------------------------------------------------------------------
// Notes: 'ParCoords' is a visualization component that displays a Parallell Coordinate chart in
//        various ways based on a range of available properties, and is rendered with the help of
//        the ParCoords library.
// ------------------------------------------------------------------------------------------------
// References: React & storybook Libs, ParCoordsPlot VizComp and ColorTag
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React from 'react';
import { action } from 'storybook/actions';

import ParCoordsPlot from './ParCoordsVis';
import ColorTag from '../../models/ColorTag';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Available VizComp setups/configs for this specific VizComp to be displayed inside storybook
// environment.
//-------------------------------------------------------------------------------------------------

// 'with simple data', 'with extent', 'with axes' and 'with selection'
//====================================================================
const foods = [
  { name: 'Asparagus', protein: 2.2, calcium: 0.024, sodium: 0.002 },
  { name: 'Butter', protein: 0.85, calcium: 0.024, sodium: 0.714 },
  { name: 'Coffeecake', protein: 6.8, calcium: 0.054, sodium: 0.351 },
  { name: 'Pork', protein: 28.5, calcium: 0.016, sodium: 0.056 },
  { name: 'Provolone', protein: 25.58, calcium: 0.756, sodium: 0.876 },
];
//====================================================================

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Adding the various stories configured above to the storybook environment.
//-------------------------------------------------------------------------------------------------
export default {
  title: 'ParCoord',
};

export const EmptyBarChart = {
  name: 'empty bar chart',
  render: () => <ParCoordsPlot id="1" />,
};

export const WithSimpleData = {
  name: 'with simple data',
  render: () => <ParCoordsPlot id="2" data={foods} />,
};

export const WithExtent = {
  name: 'with extent',
  render: () => (
    <ParCoordsPlot
      id="3"
      data={foods}
      options={{ extent: { width: 1000, height: 400 } }}
      onSelectedIndicesChange={action('selected_change')}
    />
  ),
};

export const WithAxes = {
  name: 'with axes',
  render: () => (
    <ParCoordsPlot id="4" data={foods} axes={['name', 'protein']} />
  ),
};

export const WithColorTags = {
  name: 'with ColorTags',
  render: () => {
    const cTag = new ColorTag({
      color: 'red',
      itemIndices: [0, 1, 2],
    });
    return <ParCoordsPlot id="5" data={foods} colorTags={[cTag]} />;
  },
};

export const WithSelection = {
  name: 'with selection',
  render: () => (
    <ParCoordsPlot
      id="6"
      data={foods}
      selectedIndices={[0, 1, 2]}
      onSelectedIndicesChange={action('selected_change')}
    />
  ),
};
//-------------------------------------------------------------------------------------------------
