/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
// ________________________________________________________________________________________________
// Description: This is the Storybook test displays for the React Component for the Visualization
//              View of the 'Atomic Simulation Environment' module
// ------------------------------------------------------------------------------------------------
// Notes: 'Atomic Simulation Environment' is a visualization component that do nothing really.
// ------------------------------------------------------------------------------------------------
// References: React & storybook Libs, component Vis
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React from 'react';

import ASE from './ASEVis';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Available VizComp setups/configs for this specific VizComp to be displayed inside storybook
// environment.
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Adding the various stories configured above to the storybook environment.
//-------------------------------------------------------------------------------------------------
export default {
  title: 'ASE',
};

export const Empty = {
  name: '...Empty',
  render: () => <ASE id="1" />,
};

export const WithSomething = {
  name: '...With Something',
  render: () => (
    <ASE
      id="2"
      data={{}}
      options={{
        something: 'Something',
        anotherThing: 7,
      }}
    />
  ),
};
//-------------------------------------------------------------------------------------------------
