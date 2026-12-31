/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Yoshiki Hasukawa (Student Developer and Component Design) [2023]
//          Mikael Nicander Kuwahara (Lead Developer) [2021-]
// ________________________________________________________________________________________________
// Description: This is the Inner workings and Content Manager Controler of the 'GaussianProcess' Plot View
// ------------------------------------------------------------------------------------------------
// Notes: 'GaussianProcess' is the manager of all current input that controls the final view of the
//         'GaussianProcess' visualization component.
// ------------------------------------------------------------------------------------------------
// References: 3rd party pandas & lodash libs, Internal ViewWrapper & Form Utility Support,
//             Internal GaussianProcess & GaussianProcessForm libs,
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import { DataFrame } from 'pandas-js';
import _ from 'lodash';

import withCommandInterface from './ViewWrapper';
import convertExtentValues from './FormUtils';

import GaussianProcess from '../VisComponents/GaussianProcessVis';
import GaussianProcessForm from './GaussianProcessForm';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The View Class for this Visualization Component
//-------------------------------------------------------------------------------------------------
export default class GaussianProcessView extends withCommandInterface(
  GaussianProcess,
  GaussianProcessForm
) {
  getRequiredColumn({ targetColumn }) {
    return targetColumn;
  }

  // Manages config settings changes (passed by the connected form) in the view
  handleSubmit = (values) => {
    const { id, view, updateView, colorTags, actions, dataset } = this.props;
    let newValues = { ...values };
    // filter out non-existing columns & colorTags
    if (values.filter) {
      const colorTagIds = colorTags.map((c) => c.id);
      const filteredFilters = values.filter.filter((f) =>
        colorTagIds.includes(f)
      );
      newValues.filter = filteredFilters;
    }

    // filter out featureColumns
    const columns = this.getColumnOptionArray();
    if (values.featureColumns) {
      const filteredColumns = values.featureColumns.filter((f) =>
        columns.includes(f.column)
      );
      newValues.featureColumns = filteredColumns;
    }

    // extract data
    const data = {};
    const df = new DataFrame(dataset.main.data);
    const tc = df.get(newValues.targetColumn);
    data[newValues.targetColumn] = tc.values.toArray();

    newValues.featureColumns.forEach((c) => {
      const fc = df.get(c.column);
      data[c.column] = fc.values.toArray();
    });

    newValues = convertExtentValues(newValues);
    actions.sendRequestViewUpdate(view, newValues, data);
  };

  // Manages data changes in the view
  mapData = (dataset) => {
    const { id } = this.props;
    let data = {};

    if (dataset[id]) {
      if (
        dataset.main.schema.fields.some(
          (e) => e.name === this.props.view.settings.targetColumn
        )
      ) {
        data = dataset[id];
      } else {
        data['resetRequest'] = true;
      }
    }

    return data;
  };
}
//-------------------------------------------------------------------------------------------------
