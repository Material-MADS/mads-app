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

import withCommandInterface from './ViewWrapper';
import convertExtentValues from './FormUtils';

import ViolinPlotVis from '../VisComponents/ViolinPlotVis';
import ViolinPlotForm from './ViolinPlotForm';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The View Class for this Visualization Component
//-------------------------------------------------------------------------------------------------
export default class ViolinPlotView extends withCommandInterface(
  ViolinPlotVis,
  ViolinPlotForm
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
    const { numDataAxis, category, groupCol } = options;
    const isUsed = (column) => column && column !== 'noneAtAll';
    // The groups divide the categories.
    const categories = isUsed(category) ? [category, groupCol] : [];
    return [numDataAxis, ...categories.filter(isUsed)];
  }

  getEmptySettings(settings) {
    const { extent } = settings.options;
    return {
      ...super.getEmptySettings(settings),
      data: {},
      options: { extent },
    };
  }
}
//-------------------------------------------------------------------------------------------------
