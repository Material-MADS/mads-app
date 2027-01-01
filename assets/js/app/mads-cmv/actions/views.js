/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: These are the available Actions for the 'Views' feature/module
// ------------------------------------------------------------------------------------------------
// Notes: 'Views' let us look at the data in various ways via multiple visualization components
// ------------------------------------------------------------------------------------------------
// References: api, dataset and message
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import api from '../api';
import * as datasetActions from './dataset';
import * as messageActions from './message';
import * as loadingActions from './loading';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Export constants and methods
//-------------------------------------------------------------------------------------------------
export const ADD_VIEW = 'ADD_VIEW';
export const REMOVE_VIEW = 'REMOVE_VIEW';
export const UPDATE_VIEW = 'UPDATE_VIEW';
export const UPDATE_LAYOUT = 'UPDATE_LAYOUT';
export const SORT_VIEWS = 'SORT_VIEWS';

export const VIEW_UPDATE_REMOTE_REQUEST = 'VIEW_UPDATE_REMOTE_REQUEST';
export const VIEW_UPDATE_REMOTE_SUCCESS = 'VIEW_UPDATE_REMOTE_SUCCESS';
export const VIEW_UPDATE_REMOTE_FAILURE = 'VIEW_UPDATE_REMOTE_FAILURE';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const addView = (view, index) => ({
  type: ADD_VIEW,
  view,
  index,
});
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const removeView = (id) => ({
  type: REMOVE_VIEW,
  id,
});
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const updateView = (id, settings) => {
  return {
    type: UPDATE_VIEW,
    id,
    settings,
  };
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The layout is a list of positions from react-grid-layout; "i" is the ID of the view.
//-------------------------------------------------------------------------------------------------
export const updateLayout = (layout) => ({
  type: UPDATE_LAYOUT,
  layout,
});
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Puts the views in the order of their positions.
//-------------------------------------------------------------------------------------------------
export const sortViews = () => ({ type: SORT_VIEWS });
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const requestViewUpdateRemote = (id, view) => {
  return {
    type: VIEW_UPDATE_REMOTE_REQUEST,
    id,
    view,
  };
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const receiveViewUpdateRemote = (data) => {
  return {
    type: VIEW_UPDATE_REMOTE_SUCCESS,
    content: data,
    receiveAt: Date.now(),
  };
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const requestViewUpdateRemoteFailure = (error) => ({
  type: VIEW_UPDATE_REMOTE_FAILURE,
  error,
});
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Stores the settings of the view and calculates its data with them. Returns whether that
// worked.
//-------------------------------------------------------------------------------------------------
export const sendRequestViewUpdate =
  (view, values, data) => async (dispatch) => {
    dispatch(updateView(view.id, values));
    const isCalculated = await dispatch(
      calculate(view, values, data, (result) => {
        dispatch(datasetActions.addDatasetView(view.id, result));
        return true;
      })
    );
    return Boolean(isCalculated);
  };
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Asks the server for a file made with these values. Returns its content in base64, or undefined
// if that failed. The workspace stays the same: neither the values nor the file are stored.
//-------------------------------------------------------------------------------------------------
export const requestViewFile = (view, values) =>
  calculate(view, values, {}, ({ file }) => file);
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Returns what useResult makes of the result, or shows why the calculation failed.
//-------------------------------------------------------------------------------------------------
const calculate = (view, values, data, useResult) => (dispatch) => {
  dispatch(requestViewUpdateRemote());
  dispatch(loadingActions.setLoadingState(true));

  return api.views
    .sendRequestViewUpdate({ ...view, settings: values }, data)
    .then((res) => {
      dispatch(receiveViewUpdateRemote(res.data));
      return useResult(res.data);
      // dispatch(loadingActions.setLoadingState(false));
    })
    .catch((err) => {
      console.dir(err);
      dispatch(requestViewUpdateRemoteFailure(err));
      dispatch(
        messageActions.showMessage({
          header: '',
          content: viewUpdateErrorMessage(err),
          type: 'error',
        })
      );
      // dispatch(loadingActions.setLoadingState(false));
    })
    .finally(() => {
      dispatch(loadingActions.setLoadingState(false));
    });
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const removeViewData = (id) => (dispatch) => {
  dispatch(datasetActions.removeDatasetView(id));
  dispatch(removeView(id));
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The message to show when a calculation request fails. Calculations need a
// login (design/access-control.md); a network error has no response.
//-------------------------------------------------------------------------------------------------
export function viewUpdateErrorMessage(err) {
  const status = err && err.response && err.response.status;
  if (status === 401 || status === 403) {
    return 'Log in to run calculations. Saved results stay visible without logging in.';
  }
  const detail =
    err && err.response && err.response.data && err.response.data.detail;
  return detail || 'The calculation failed. Please try again later.';
}
