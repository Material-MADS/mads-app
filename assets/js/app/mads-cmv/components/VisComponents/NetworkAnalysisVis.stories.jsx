/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
// ________________________________________________________________________________________________
// Description: This is the Storybook test displays for the React Component for the Visualization
//              View of the 'NetworkAnalysis' module
// ------------------------------------------------------------------------------------------------
// Notes: 'Scatter3D' is a visualization component that displays a classic 3D Scatter Plot in
//        various ways based on a range of available properties, and is rendered with the help of the
//        Plotly library.
// ------------------------------------------------------------------------------------------------
// References: React & storybook Libs, NetworkAnalysis VizComp
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React from 'react';

import NetworkAnalysis from './NetworkAnalysisVis';
import materials from './testdata/data-ex';

//-------------------------------------------------------------------------------------------------
// What the server answers: the links (source node, target node, weight), and the centrality and
// the cluster of each node.
//-------------------------------------------------------------------------------------------------
const smallNetwork = {
  linkList: [
    { sn: 'Pt', tn: 'Ni', lw: 3 },
    { sn: 'Pt', tn: 'Co', lw: 1 },
    { sn: 'Ni', tn: 'Co', lw: 2 },
    { sn: 'Co', tn: 'Fe', lw: 1 },
    { sn: 'Fe', tn: 'O', lw: 5 },
  ],
  cerl: { Pt: 0.5, Ni: 0.5, Co: 0.75, Fe: 0.5, O: 0.25 },
  clusters: { Pt: 0, Ni: 0, Co: 0, Fe: 1, O: 1 },
  clustering: true,
  centralityType: 'Degree',
  graphLayout: 'Force-Directed Layouts',
  remainLonelyNodes: false,
};

// The space group and the crystal system of each material
const fileNetwork = {
  linkList: materials.map((material) => ({
    sn: material.Spacegroup,
    tn: material['Crystal System'],
    lw: 1,
  })),
  cerl: {},
  clusters: {},
  centralityType: '',
  graphLayout: 'Force-Directed Layouts',
  remainLonelyNodes: false,
};
//-------------------------------------------------------------------------------------------------

export default {
  title: 'NetworkAnalysis',
};

export const Empty = {
  name: '...empty',
  render: () => <NetworkAnalysis id="1" />,
};

export const WithSmallData = {
  name: '...with small data',
  render: () => <NetworkAnalysis id="2" data={smallNetwork} />,
};

export const WithFileData = {
  name: '...with file data',
  render: () => <NetworkAnalysis id="3" data={fileNetwork} />,
};
