/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
// ________________________________________________________________________________________________
// Description: This is the Inner workings and Content Manager Controler of the 'GapMinder' Plot View
// ------------------------------------------------------------------------------------------------
// Notes: 'GapMinder' is the manager of all current input that controls the final view of the
//         'GapMinder' visualization component.
// ------------------------------------------------------------------------------------------------
// References: 3rd party pandas & lodash libs, Internal ViewWrapper & Form Utility Support,
//             Internal GapMinder & GapMinderForm libs,
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import { DataFrame } from 'pandas-js';
import _ from 'lodash';

import withCommandInterface from './ViewWrapper';
import convertExtentValues from './FormUtils';

import GapMinder from '../VisComponents/GapMinderVis';
import GapMinderForm from './GapMinderForm';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The View Class for this Visualization Component
//-------------------------------------------------------------------------------------------------
export default class GapMinderView extends withCommandInterface(
  GapMinder,
  GapMinderForm
) {
  // Manages config settings changes (passed by the connected form) in the view
  handleSubmit = (values) => {
    const { id, view, updateView, colorTags, actions, dataset } = this.props;
    let newValues = { ...values };

    // extract data
    let theData = dataset.main.data;

    newValues = convertExtentValues(newValues);
    newValues.data = { data: theData };

    updateView(id, newValues);
  };

  // The chart is drawn from the data in the settings
  mapData = () => ({});

  getRequiredColumn({ options }) {
    return options.requiredFields?.[0];
  }

  getEmptySettings(settings) {
    const { extent, requiredFields } = settings.options;
    return {
      ...super.getEmptySettings(settings),
      data: {},
      options: { extent, requiredFields },
    };
  }
}
//-------------------------------------------------------------------------------------------------
