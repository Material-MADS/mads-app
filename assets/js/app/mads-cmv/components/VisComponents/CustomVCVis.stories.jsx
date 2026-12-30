/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
// ________________________________________________________________________________________________
// Description: This is the Storybook test displays for the React Component for the Visualization
//              View of the 'CustomVC' module
// ------------------------------------------------------------------------------------------------
// Notes: 'CustomVC' is a visualization component that can display more or less any of the other
//        VizComps available based on a range of available properties.
// ------------------------------------------------------------------------------------------------
// References: React & storybook Libs, CustomVC VizComp and all other used VizComps
=================================================================================================*/

// IMPORT SECTION
//===================================================================================================================

// Main Dependent libraries (React and related)
//---------------------------------------------
import React from 'react';

// Storybook libraries
//---------------------------------------------

// Main Base Visual Component
//----------------------------
import CustomVC from './CustomVCVis';

// Component Related Data
//----------------------------
import { getPieDataPack } from './PieChartVis.stories';
import { getBarChartDataPack } from './BarVis.stories';
import { getLineCurveDataPack } from './LineChartVis.stories';
import { getHeatMapDataPack } from './HeatMapVis.stories';
import { getImageViewDataPack } from './ImageVis.stories';
import { getMol3DDataPack } from './Molecule3DVis.stories';
import { getQuadBarDataPack } from './QuadBarChartVis.stories';
import { getScatterDataPack } from './ScatterVis.stories';
import { getScatter3DDataPack } from './Scatter3DVis.stories';
import localTestImg from './testdata/DoD.jpg';

// PieChart Example
//=========================================
const pieDataPack = getPieDataPack();
pieDataPack.options['VisComp'] = 'PieChart';
//=========================================

// BarChart Example
//=========================================
const barChartDataPack = getBarChartDataPack();
barChartDataPack.options['VisComp'] = 'BarChart';
//=========================================

// LineChart Example
//=========================================
const lineChartDataPack = getLineCurveDataPack();
lineChartDataPack.options['VisComp'] = 'LineChart';
//=========================================

// HeatMap Example
//=========================================
const heatMapDataPack = getHeatMapDataPack();
heatMapDataPack.options['VisComp'] = 'HeatMap';
//=========================================

// ImageView Example
//=========================================
const imageViewDataPack = getImageViewDataPack();
imageViewDataPack.options['VisComp'] = 'ImageView';
imageViewDataPack.options.title = 'Image in a Custom View';
imageViewDataPack.options.caption = 'An image file of this project';
imageViewDataPack.options.imgData = localTestImg;
//=========================================

// Molecule3D Example
//=========================================
const mol3DDataPack = getMol3DDataPack();
mol3DDataPack['options'] = { VisComp: 'Molecule3D' };
//=========================================

// Periodic Table Example (need no extrenal data)
//=========================================
const periodicTableElementDataPack = {
  options: { VisComp: 'PeriodicTableChart' },
};
//=========================================
//=========================================

// QuadBar Example
//=========================================
const quadBarDataPack = getQuadBarDataPack();
quadBarDataPack['options'] = { VisComp: 'QuadBarChart' };
//=========================================

// Scatter Example
//=========================================
const scatterDataPack = getScatterDataPack();
scatterDataPack['options'] = { VisComp: 'Scatter' };
//=========================================

// Scatter3D Example
//=========================================
const scatter3DDataPack = getScatter3DDataPack();
scatter3DDataPack.options['VisComp'] = 'Scatter3D';
//=========================================

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Adding the various stories configured above to the storybook environment.
//-------------------------------------------------------------------------------------------------
export default {
  title: 'CustomVC',
};

export const Empty = {
  name: '...empty',
  render: () => <CustomVC />,
};

export const PieChartExample = {
  name: '...PieChart Example',
  render: () => (
    <CustomVC
      data={pieDataPack.data}
      mappings={pieDataPack.mappings}
      options={pieDataPack.options}
    />
  ),
};

export const BarChartExample = {
  name: '...BarChart Example',
  render: () => (
    <CustomVC
      data={barChartDataPack.data}
      mappings={barChartDataPack.mappings}
      options={barChartDataPack.options}
      onSelectedIndicesChange={barChartDataPack.onSelectedIndicesChange}
    />
  ),
};

export const LineChartExample = {
  name: '...LineChart Example',
  render: () => (
    <CustomVC
      data={lineChartDataPack.data}
      options={lineChartDataPack.options}
    />
  ),
};

export const HeatMapExample = {
  name: '...HeatMap Example',
  render: () => (
    <CustomVC data={heatMapDataPack.data} options={heatMapDataPack.options} />
  ),
};

export const ImageViewExample = {
  name: '...ImageView Example',
  render: () => (
    <CustomVC
      id="custom-image"
      data={imageViewDataPack.data}
      options={imageViewDataPack.options}
    />
  ),
};

export const Molecule3DExample = {
  name: '...Molecule3D Example',
  render: () => (
    <CustomVC data={mol3DDataPack.data} options={mol3DDataPack['options']} />
  ),
};

export const PeriodicTableExample = {
  name: '...Periodic Table Example',
  render: () => <CustomVC options={periodicTableElementDataPack.options} />,
};

export const QuadBarChartExample = {
  name: '...QuadBarChart Example',
  render: () => (
    <CustomVC
      data={quadBarDataPack.data}
      mappings={quadBarDataPack.mappings}
      options={quadBarDataPack.options}
    />
  ),
};

export const ScatterExample = {
  name: '...Scatter Example',
  render: () => (
    <CustomVC
      data={scatterDataPack.data}
      mappings={scatterDataPack.mappings}
      options={scatterDataPack.options}
    />
  ),
};

export const Scatter3DExample = {
  name: '...Scatter3D Example',
  render: () => (
    <CustomVC
      data={scatter3DDataPack.data}
      options={scatter3DDataPack.options}
    />
  ),
};
//-------------------------------------------------------------------------------------------------
