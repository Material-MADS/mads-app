/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
// ________________________________________________________________________________________________
// Description: This is the Storybook test displays for the React Component for the Visualization
//              View of the 'MLP' module
// ------------------------------------------------------------------------------------------------
// Notes: 'MLP' shows the learning curve of a neural network, or its predictions.
// ------------------------------------------------------------------------------------------------
// References: React & storybook Libs, component Vis
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React from 'react';

import MLP from './MLPVis';

// The loss after each epoch, for the training (d1) and the validation data (d2)
const epochs = Array.from({ length: 30 }, (_, i) => i + 1);
const losses = {
  d1: { data: epochs.map((epoch) => ({ epoch, Loss: 1 / epoch })) },
  d2: { data: epochs.map((epoch) => ({ epoch, Loss: 1 / epoch + 0.1 })) },
};

const predictions = [1, 2, 3, 4, 5, 6].map((True, i) => ({
  True,
  Predict: True + (i % 2 ? 0.3 : -0.2),
}));

export default {
  title: 'MLP',
};

export const Empty = {
  name: '...Empty',
  render: () => <MLP id="1" />,
};

export const LearningCurve = {
  name: '...Learning Curve',
  render: () => (
    <MLP id="2" data={losses} mappings={{ x: 'epoch', y: 'Loss' }} />
  ),
};

export const TrueVersusPredicted = {
  name: '...True Versus Predicted',
  render: () => (
    <MLP
      id="3"
      data={{ d1: { data: predictions }, d2: { data: [] } }}
      mappings={{ x: 'yield', y: 'yield' }}
    />
  ),
};
