/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: These are the available Actions for the 'Prediction' feature/module
// ------------------------------------------------------------------------------------------------
// Notes: 'Prediction' let us create predictions based on previous ML runs in our components
// ------------------------------------------------------------------------------------------------
// References: api and message
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import api from '../api';
import { setLoadingState } from './loading';
import * as messageActions from './message';
import { viewUpdateErrorMessage } from './views';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Export constants and methods
//-------------------------------------------------------------------------------------------------
export const MODEL_TEST = 'MODEL_TEST';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
const createNewModel = async (model) => {
  const resCreated = await api.prediction.createModel(model);
  const createdModel = resCreated.data;

  return createdModel;
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
const updateModel = async (id, model) => {
  const resUpdated = await api.prediction.updateModel(id, model);
  const updatedModel = resUpdated.data;

  return updatedModel;
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Returns whether the model was stored.
export const saveModel =
  (name, viewSettings, overwrite, id) => async (dispatch) => {
    const model = { name, metadata: {}, viewSettings };
    let isStored = true;
    let message = {
      header: 'Info',
      content: 'The model is stored.',
      type: 'info',
    };

    dispatch(setLoadingState(true));
    try {
      if (overwrite) {
        await updateModel(id, model);
      } else {
        await createNewModel(model);
      }
    } catch (error) {
      console.error(error);
      isStored = false;
      message = {
        header: 'Error',
        content: `The model is not stored. ${viewUpdateErrorMessage(error)}`,
        type: 'error',
      };
    }
    dispatch(setLoadingState(false));
    dispatch(messageActions.setMessage(message));
    dispatch(messageActions.setMessageOpen(true));
    return isStored;
  };
//-------------------------------------------------------------------------------------------------
