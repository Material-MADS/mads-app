import { WORKSPACE_SAVED } from '../actions';

/**
 * The contents of the workspace when it was last saved or opened, see
 * "hasUnsavedChanges". The root reducer sets them when it is opened.
 */
export default function savedContents(state = null, action) {
  return action.type === WORKSPACE_SAVED ? action.contents : state;
}
