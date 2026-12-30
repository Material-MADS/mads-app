/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: These are the available operations for the 'Views' feature/module
// ------------------------------------------------------------------------------------------------
// Notes: 'Views' let us look at the data in various ways via multiple visualization components
// ------------------------------------------------------------------------------------------------
// References: None
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Available model Operations
//-------------------------------------------------------------------------------------------------
const getUpdatedViewsState = (state, id, settings) =>
  state.map((view) => (view.id === id ? { ...view, settings } : view));

const getMovedViewsState = (state, layout) =>
  state.map((view) => ({
    ...view,
    rgl: layout.find((item) => item.i === view.id) ?? view.rgl,
  }));
//-------------------------------------------------------------------------------------------------

export default {
  getUpdatedViewsState,
  getMovedViewsState,
};
