/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: These are the available Actions for the 'Workspace' feature/module
// ------------------------------------------------------------------------------------------------
// Notes: 'Workspace' let us save and load a set of views (visualization components) as a
//        group (workspace)
// ------------------------------------------------------------------------------------------------
// References: api, message, loading and workspace models
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import isEqual from 'lodash/isEqual';
import api from '../api';
import Workspace from '../models/Workspace';
import { workspaceContents } from '../operations/workspace';
import { updateMainDataset } from './dataset';
import * as messageActions from './message';
import * as loadingActions from './loading';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Export constants and methods
//-------------------------------------------------------------------------------------------------
export const WORKSPACE_INFO_REQUEST = 'WORKSPACE_INFO_REQUEST';
export const WORKSPACE_INFO_SUCCESS = 'WORKSPACE_INFO_SUCCESS';
export const WORKSPACE_INFO_FAILURE = 'WORKSPACE_INFO_FAILURE';

export const WORKSPACE_STATE_RESET = 'WORKSPACE_STATE_RESET';
export const WORKSPACE_SAVED = 'WORKSPACE_SAVED';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
const requestWorkspaceInfo = () => ({
  type: WORKSPACE_INFO_REQUEST,
});
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
const receiveWorkspaceInfo = (data) => ({
  type: WORKSPACE_INFO_SUCCESS,
  data,
  receivedAt: Date.now(),
});
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
const getWorkspaceInfoFailure = (error) => ({
  type: WORKSPACE_INFO_FAILURE,
  error,
});
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
const workspaceSaved = (contents) => ({
  type: WORKSPACE_SAVED,
  contents,
});
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const resetWorkspace = (workspace) => ({
  type: WORKSPACE_STATE_RESET,
  workspace,
});
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
const fetchCurrentWorkspaceInfo = () => (dispatch) => {
  dispatch(requestWorkspaceInfo());

  if (window.workspaceId) {
    dispatch(loadingActions.setLoadingState(true));
    return api.workspace
      .fetchWorkspaceInfo(window.workspaceId)
      .then((res) => {
        const workspace = res.data;
        const sourceId = workspace.contents?.dataSources?.selectedDataSource;
        const savedDataset = workspace.contents?.dataset?.main;

        dispatch(loadingActions.setLoadingState(true));
        dispatch(receiveWorkspaceInfo(workspace));
        dispatch(resetWorkspace(workspace));

        if (
          sourceId === undefined ||
          sourceId === null ||
          savedDataset === undefined ||
          savedDataset === null
        ) {
          return;
        }

        return api.datasources
          .fetchDataSourceContent(sourceId)
          .then((response) => {
            if (!response.ok) {
              throw new Error(`Data source check failed: ${response.status}`);
            }

            return response.json();
          })
          .then(
            (currentDataset) => {
              if (!isEqual(savedDataset, currentDataset)) {
                dispatch(
                  messageActions.showMessage({
                    header: 'Data source changed',
                    content:
                      'The data source used in this workspace has changed. Would you like to load the updated data? If you do, save the workspace to keep the change.',
                    type: 'workspace-data-changed',
                  })
                );
              }
            },
            () => {
              dispatch(
                messageActions.showMessage({
                  header: 'Unable to compare data',
                  content:
                    'Could not check whether the data source used in this workspace has changed.',
                  type: 'warning',
                })
              );
            }
          );
      })
      .catch((err) => {
        dispatch(getWorkspaceInfoFailure(err));
        // dispatch(loadingActions.setLoadingState(false));
      })
      .finally(() => {
        dispatch(loadingActions.setLoadingState(false));
      });
  }

  return dispatch(getWorkspaceInfoFailure());
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const loadUpdatedWorkspaceData = () => async (dispatch, getState) => {
  const sourceId = getState().dataSources.selectedDataSource;
  dispatch(loadingActions.setLoadingState(true));

  try {
    const response = await api.datasources.fetchDataSourceContent(sourceId);
    if (!response.ok) {
      throw new Error(`Data source request failed: ${response.status}`);
    }

    dispatch(updateMainDataset(await response.json()));
    dispatch(
      messageActions.setMessage({
        header: 'Updated data loaded',
        content:
          'The updated data is loaded. Save the workspace to keep this change.',
        type: 'info',
      })
    );
    dispatch(messageActions.setMessageOpen(true));
  } catch (error) {
    dispatch(
      messageActions.setMessage({
        header: 'Unable to load updated data',
        content: `The updated data could not be loaded: ${error.message}`,
        type: 'warning',
      })
    );
    dispatch(messageActions.setMessageOpen(true));
  } finally {
    dispatch(loadingActions.setLoadingState(false));
  }
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const fetchWorkspaceInfoIfNeeded = () => (dispatch, getState) => {
  return dispatch(fetchCurrentWorkspaceInfo());
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
const createNewWorkspace = async (workspace) => {
  const resCreated = await api.workspace.createWorkspace(workspace);
  const createdWorkspace = resCreated.data;
  window.workspaceId = createdWorkspace.id;
  window.history.pushState(
    '',
    '',
    Urls['analysis:workspace-detail'](createdWorkspace.id)
  );

  return createdWorkspace;
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
const updateWorkspace = async (id, workspace) => {
  const resUpdated = await api.workspace.updateWorkspace(id, workspace);
  const updatedWorkspace = resUpdated.data;
  window.workspaceId = id;
  window.history.pushState('', '', Urls['analysis:workspace-detail'](id));

  return updatedWorkspace;
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
export const saveWorkspace =
  (name, overwrite, id) => async (dispatch, getState) => {
    const state = getState();
    const workspace = new Workspace({ name });
    const contents = workspaceContents(state);
    workspace.contents = contents;

    if (overwrite) {
      const updatedWorkspace = await updateWorkspace(id, { contents });
      dispatch(receiveWorkspaceInfo(updatedWorkspace));
      dispatch(workspaceSaved(contents));
      dispatch(
        messageActions.setMessage({
          header: 'Info',
          content: 'The workspace is stored.',
          type: 'info',
        })
      );
      dispatch(messageActions.setMessageOpen(true));
      return;
    }

    // create new workspace
    const createdWorkspace = await createNewWorkspace(workspace);
    dispatch(receiveWorkspaceInfo(createdWorkspace));
    dispatch(workspaceSaved(contents));
    dispatch(
      messageActions.setMessage({
        header: 'Info',
        content: 'The workspace is stored.',
        type: 'info',
      })
    );
    dispatch(messageActions.setMessageOpen(true));
  };
//-------------------------------------------------------------------------------------------------
