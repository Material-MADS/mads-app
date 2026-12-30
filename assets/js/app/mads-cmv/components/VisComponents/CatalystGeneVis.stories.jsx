/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
// ________________________________________________________________________________________________
// Description: This is the Storybook test displays for the React Component for the Visualization
//              View of the 'CatalystGene' module
// ------------------------------------------------------------------------------------------------
// Notes: 'CatalystGene' compares catalysts by their genes.
// ------------------------------------------------------------------------------------------------
// References: React & storybook Libs, component Vis
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React from 'react';

import CatalystGene from './CatalystGeneVis';

const table = {
  scaledData: { Pt: [0.1, 0.5, 0.9], Ni: [0.8, 0.4, 0.2] },
  visualizationMethod: 'Table',
  areaData: {},
  dfDistanceIntroduced: {
    Catalyst: ['A', 'B', 'C'],
    distance: [0, 1, 2],
    gene: ['ab', 'aa', 'bb'],
  },
};

export default {
  title: 'CatalystGene',
};

export const Empty = {
  name: '...Empty',
  render: () => <CatalystGene id="1" />,
};

export const Table = {
  name: '...Table',
  render: () => (
    <CatalystGene id="2" data={table} colorTags={[]} selectedIndices={[]} />
  ),
};
