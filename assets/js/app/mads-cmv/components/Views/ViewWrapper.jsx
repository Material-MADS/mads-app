/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: This is the Wrapper Container for all Views that holds the different VisComps
// ------------------------------------------------------------------------------------------------
// Notes: 'ViewWrapper' is the View manager / controller that holds each various VisComp View
//        and gives us the needed interface to remove or edit the VisComp.
// ------------------------------------------------------------------------------------------------
// References: react, prop-types and semantic-ui-react libs, Needed FormField components
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React from 'react';
import PropTypes from 'prop-types';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Popup } from '../ui/Popup';
import {
  Modal,
  ModalActions,
  ModalContent,
  ModalDescription,
  ModalHeader,
} from '../ui/Modal';
import { isEqual, uniq } from 'lodash';

import DevStage from '../FormFields/DevStage';

const quote = (names) => names.map((name) => `"${name}"`).join(', ');

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The ViewWrapper Package
//-------------------------------------------------------------------------------------------------
export default function withCommandInterface(
  WrappedComponent,
  SettingForm,
  settings = {},
  properties = {}
) {
  const AboutInfoModal = ({
    compName,
    description,
    manual,
    devInfo,
    superInfo,
    academicInfo,
  }) => {
    const [open, setOpen] = React.useState(false);

    const theDescription =
      description != ''
        ? description
        : 'No description provided for this component';

    const TheDeveloper = () => {
      if (devInfo.length == 1) {
        return (
          <p
            style={{
              marginLeft: '10px',
              fontFamily: 'Georgia',
              fontWeight: 'bold',
              fontSize: '18px',
            }}
          >
            {devInfo[0].name}{' '}
            <span style={{ fontSize: '16px' }}>
              ({devInfo[0].affiliation}){' '}
              <a
                href={devInfo[0].link}
                target="_blank"
                rel="noopener noreferrer"
                style={{ marginLeft: '7px' }}
              >
                <Icon name="eye" />
              </a>
            </span>
          </p>
        );
      } else if (devInfo.length > 1) {
        return (
          <ul>
            {devInfo.map((di, index) => {
              return (
                <li
                  style={{
                    fontFamily: 'Georgia',
                    fontWeight: 'bold',
                    fontSize: '18px',
                  }}
                  key={index}
                >
                  {di.name}{' '}
                  <span style={{ fontSize: '16px' }}>
                    ({di.affiliation}){' '}
                    <a
                      href={di.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ marginLeft: '7px' }}
                    >
                      <Icon name="eye" />
                    </a>
                  </span>
                </li>
              );
            })}
          </ul>
        );
      } else {
        return (
          <p
            style={{
              marginLeft: '10px',
              fontFamily: 'Georgia',
              fontWeight: 'normal',
              fontSize: '15px',
            }}
          >
            This Developer has Decided to Remain Anonymous
          </p>
        );
      }
    };

    const TheManual = () => {
      if (manual != '') {
        return (
          <p
            style={{
              marginLeft: '10px',
              fontFamily: 'Georgia',
              fontWeight: 'bold',
              fontSize: '16px',
            }}
          >
            <a
              href={manual}
              target="_blank"
              rel="noopener noreferrer"
              style={{ marginLeft: '7px' }}
            >
              {compName} Online Manual <Icon name="eye" />
            </a>{' '}
          </p>
        );
      } else {
        return (
          <p
            style={{
              marginLeft: '10px',
              fontFamily: 'Georgia',
              fontWeight: 'normal',
              fontSize: '15px',
            }}
          >
            No Additional Manual Required
          </p>
        );
      }
    };

    const TheSupervisors = () => {
      if (superInfo.length == 1) {
        return (
          <div>
            <ModalDescription>
              <div className="ui header">
                Under the Supervision and Guiding Hand of
              </div>
              <p
                style={{
                  marginLeft: '10px',
                  fontFamily: 'Garamond',
                  fontWeight: 'bold',
                  fontSize: '16px',
                }}
              >
                {superInfo[0].name}{' '}
                <span style={{ fontSize: '14px' }}>
                  ({superInfo[0].affiliation}){' '}
                  <a
                    href={superInfo[0].link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ marginLeft: '7px' }}
                  >
                    <Icon name="eye" />
                  </a>
                </span>
              </p>
            </ModalDescription>
            <hr />
            <br />
          </div>
        );
      } else if (superInfo.length > 1) {
        return (
          <div>
            <ModalDescription>
              <div className="ui header">
                Under the Supervision and Guiding Hand of
              </div>
              <ul>
                {superInfo.map((si, index) => {
                  return (
                    <li
                      style={{
                        fontFamily: 'Garamond',
                        fontWeight: 'normal',
                        fontSize: '16px',
                      }}
                      key={index}
                    >
                      {si.name}{' '}
                      <span style={{ fontSize: '14px' }}>
                        ({si.affiliation}){' '}
                        <a
                          href={si.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ marginLeft: '7px' }}
                        >
                          <Icon name="eye" />
                        </a>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </ModalDescription>
            <hr />
            <br />
          </div>
        );
      } else {
        return <span></span>;
      }
    };

    const TheAcademicInfo = () => {
      if (academicInfo.length > 0) {
        return (
          <ul>
            {academicInfo.map((ai, index) => {
              return (
                <li
                  style={{
                    fontSize: '16px',
                    fontStyle: 'italic',
                    fontWeight: 'bold',
                  }}
                  key={index}
                >
                  {ai.title}{' '}
                  <a
                    href={ai.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ marginLeft: '7px' }}
                  >
                    <Icon name="eye" />
                  </a>
                </li>
              );
            })}
          </ul>
        );
      } else {
        return (
          <p
            style={{
              marginLeft: '10px',
              fontSize: '16px',
              fontStyle: 'italic',
              fontWeight: 'bold',
            }}
          >
            No Academic Papers has yet been published in relation to this
            Component
          </p>
        );
      }
    };

    return (
      <>
        <div
          style={{ float: 'right', marginRight: '4px' }}
          onClick={() => setOpen(true)}
        >
          <label>
            <Popup
              trigger={
                <span style={{ fontSize: '14px', color: 'blue' }}>ⓘ</span>
              }
              size="small"
              wide="very"
            >
              <p>About {compName}</p>
            </Popup>
          </label>
        </div>
        <Modal open={open} onClose={() => setOpen(false)}>
          <ModalHeader>About {compName}</ModalHeader>
          <ModalContent>
            <ModalDescription>
              <div className="ui header">Description</div>
              <p style={{ marginLeft: '10px' }}>{theDescription}</p>
            </ModalDescription>
            <hr />
            <br />
            <ModalDescription>
              <div className="ui header">Component Manual</div>
              <TheManual />
            </ModalDescription>
            <hr />
            <br />
            <ModalDescription>
              <div className="ui header">This Component was Developed by</div>
              <TheDeveloper />
            </ModalDescription>
            <hr />
            <br />
            <TheSupervisors />
            <ModalDescription>
              <div className="ui header">Related Academic Papers</div>
              <TheAcademicInfo />
            </ModalDescription>
          </ModalContent>
          <ModalActions>
            <Button onClick={() => setOpen(false)}>Close</Button>
          </ModalActions>
        </Modal>
      </>
    );
  };

  // The ViewWrapper Class
  class ViewWrapper extends React.Component {
    componentDidMount() {
      this.makeCopy();

      if (this.props.devStage != 'Stable Release') {
        this.props.actions.showMessage({
          header: 'STILL UNDER DEVELOPMENT',
          content:
            'This component (' +
            this.props.view.name +
            ') is still in development and might change a lot before it is released. It is only available in ' +
            this.props.devStage +
            ' state and should only be used for testing and not in production.',
          type: 'warning',
        });
      }
    }

    componentDidUpdate() {
      this.makeCopy();
    }

    // Make the chart of a duplicated view. Without its column, that waits until
    // the data source is back.
    makeCopy = () => {
      const { settings: viewSettings } = this.props.view;
      if (!viewSettings.isDupli || this.isColumnMissing()) return;
      viewSettings.isDupli = false;
      try {
        this.useSettings(viewSettings);
        this.tellDroppedColumns();
      } catch (error) {
        // Other errors need no message, just dont try again with this one
        if (error.missingColumns) this.tellFailure(viewSettings, error);
      }
    };

    state = {
      propSheetOpen: false,
    };

    show = () => {
      this.setState({ propSheetOpen: true });
    };

    close = () => {
      this.setState({ propSheetOpen: false });
    };

    getColumnOptions = () => {
      const { dataset } = this.props;
      const { main } = dataset;

      let columnOptions = [];

      // collect options from the main dataset
      if (main.schema) {
        columnOptions = main.schema.fields.map((f) => ({
          key: f.name,
          text: f.name,
          value: f.name,
        }));
      }

      // collect options from views
      const keys = Object.keys(dataset);

      keys.forEach((k) => {
        if (k === 'main') {
          return;
        }
      });

      return columnOptions;
    };

    getColumnOptionArray = () => {
      const { dataset } = this.props;
      const { main } = dataset;

      let columnOptions = [];
      if (main.schema) {
        columnOptions = main.schema.fields.map((f) => f.name);
      }
      return columnOptions;
    };

    getSelection = (selection) => {
      // Note: override this if necessary
      return selection;
    };

    handleModelSave = (name, overwrite, id) => {
      // Note: override this if necessary
    };

    handleSelectionChange = (indices) => {
      // Note: override this if needed
      const { updateSelection } = this.props;

      updateSelection(indices);
    };

    handleSubmit = (values) => {
      // Note: override this if necessary or more exactly... "handleSubmit" needs to be overridden.
      console.error('"handleSubmit" needs to be overridden.');
    };

    mapData = (dataset) => {
      // Note: override this if you want to have special mappings of data
      return dataset.main.data;
    };

    getRequiredColumn(viewSettings) {
      // Note: override this if the view needs the columns it was made with. The
      // view is shown empty while the data source has no such column. Return a
      // list if the form clears its values when any of several is missing.
      return undefined;
    }

    // The settings for the chart and the form while the column is missing. Both
    // write into what they get, so they get copies.
    getEmptySettings(viewSettings) {
      // Note: override this if the chart or the form does not clear itself.
      const { mappings, options } = viewSettings;
      return {
        ...viewSettings,
        ...(mappings && { mappings: { ...mappings } }),
        ...(options && { options: { ...options } }),
      };
    }

    getMissingColumns = () => {
      const { dataset, view } = this.props;
      const columns = [this.getRequiredColumn(view.settings)].flat();
      const fields = dataset.main.schema?.fields ?? [];
      if (fields.length === 0) return [];
      return uniq(columns).filter(
        (c) => c && !fields.some((f) => f.name === c)
      );
    };

    isColumnMissing = () => this.getMissingColumns().length > 0;

    // What the user has to know about in the settings. The default options of
    // some views name columns too, which nobody selected.
    getMissingSelection = () => {
      const { defaultOptions, view } = this.props;
      const { data, options } = view.settings;
      const isNew = !data && isEqual(options, defaultOptions);
      const defaults = { mappings: {}, options: defaultOptions ?? {} };
      const names = isNew ? [this.getRequiredColumn(defaults)].flat() : [];
      return this.getMissingColumns().filter((c) => !names.includes(c));
    };

    // The settings for the chart and the form. The settings of the view itself
    // stay as they are, so that the chart is back with its data source.
    getShownSettings = () => {
      const { settings: viewSettings } = this.props.view;
      if (!this.isColumnMissing()) {
        this.empty = undefined;
        return viewSettings;
      }
      // The chart is drawn again when it gets other objects.
      const { schema } = this.props.dataset.main;
      if (
        this.empty?.madeFrom !== viewSettings ||
        this.empty.schema !== schema
      ) {
        this.empty = {
          madeFrom: viewSettings,
          schema,
          // Submitting the form makes a copy that is still to be made.
          settings: { ...this.getEmptySettings(viewSettings), isDupli: false },
        };
      }
      return this.empty.settings;
    };

    // handleSubmit calls this to leave out the features that the data source
    // lacks. The user is told which ones, also if too few are left.
    keepExistingColumns = (features, { atLeast = 1 } = {}) => {
      const columns = this.getColumnOptionArray();
      const nameOf = (feature) => feature.column ?? feature;
      const kept = features.filter((f) => columns.includes(nameOf(f)));
      const dropped = features.filter((f) => !kept.includes(f)).map(nameOf);
      if (dropped.length > 0 && kept.length < atLeast) {
        throw Object.assign(new Error('Too few features are left'), {
          missingColumns: dropped,
        });
      }
      this.droppedColumns.push(...dropped);
      return kept;
    };

    // handleSubmit calls this when the user has to change the settings first.
    refuse = (advice) => {
      throw Object.assign(new Error(advice), { advice });
    };

    useSettings = (values) => {
      this.droppedColumns = [];
      this.handleSubmit(values);
    };

    tellDroppedColumns = (columns = this.droppedColumns, before = '') => {
      if (columns.length === 0) return;
      this.props.actions.showMessage({
        header: 'Some features were left out',
        content: `${before}The data source has no column ${quote(columns)}. The calculation uses only the other features.`,
        type: 'warning',
      });
    };

    // The form calls this with its values when they are valid.
    onFormSubmit = (values) => {
      try {
        this.useSettings(values);
        this.submitted = true;
        // The message that the model is stored would replace this one.
        if (!this.isSavingModel) this.tellDroppedColumns();
      } catch (error) {
        this.tellFailure(values, error);
      }
    };

    tellFailure = (values, error) => {
      this.props.actions.showMessage({
        header: 'The settings cannot be used',
        content: this.explainFailure(values, error),
        type: 'error',
      });
    };

    explainFailure = (values, error) => {
      if (error.advice) return error.advice;
      const { targetColumn, solventColumn } = values;
      const columns = this.getColumnOptionArray();
      const missing = [
        ...[targetColumn, solventColumn].filter(
          (c) => c && !columns.includes(c)
        ),
        ...(error.missingColumns ?? []),
      ];
      if (missing.length === 0) {
        console.error(error);
        return 'The chart could not be made with these settings. Please check the selected columns.';
      }
      return `The data source has no column ${quote(missing)}. Please select another column, or the data source that the view was made with.`;
    };

    // Returns whether the settings were used. They are not if a field is wrong
    // or if handleSubmit fails.
    submitForm = () => {
      this.submitted = false;
      this.formReference.submit();
      return this.submitted;
    };

    // Calculate a view whose model can be saved. handleSubmit calls this.
    calculateModel = (newValues, data) => {
      const { actions, dataset, id, view } = this.props;
      // Another result has arrived since the calculation was started.
      const isShown =
        dataset[id] &&
        dataset[id] !== this.previousResult &&
        isEqual(this.modelParams?.newValues, newValues) &&
        isEqual(this.modelParams?.data, data);
      if (!this.isSavingModel || !isShown) {
        this.previousResult = dataset[id];
        this.calculation = actions.sendRequestViewUpdate(view, newValues, data);
      }
      // The view of the props still has the settings from before.
      this.modelParams = {
        view: { ...view, settings: newValues },
        newValues,
        data,
      };
    };

    // Save the model for the settings in the form, submitted or not. The chart
    // is calculated too if it shows other settings.
    submitAndSaveModel = async (name, overwrite, id) => {
      this.isSavingModel = true;
      const isSubmitted = this.submitForm();
      this.isSavingModel = false;
      if (!isSubmitted) return;
      const { droppedColumns, modelParams } = this;
      // One after the other: both show the same loading indicator.
      if (!(await this.calculation)) return;
      const { saveModel } = this.props.actions;
      if (await saveModel(name, modelParams, overwrite, id)) {
        this.tellDroppedColumns(droppedColumns, 'The model is stored. ');
      }
    };

    onSubmitClick = () => {
      if (this.submitForm()) this.close();
    };

    onDeleteClick = (id) => {
      this.props.removeView(id);
    };

    onDuplicateClick = (id, view) => {
      this.props.duplicateView(id, view);
    };

    render() {
      const {
        dataset,
        removeView,
        view,
        id,
        selection,
        defaultOptions,
        customButtons,
        colorTags,
        isLoggedIn,
        showMessage,
        actions,
        getNewAvailableId,
        version,
        devStage,
        freeMobilityEnabled,
        devInfo,
        manual,
        superInfo,
        academicInfo,
        description,
      } = this.props;

      const { main } = dataset;
      const { propSheetOpen } = this.state;
      const columnOptions = this.getColumnOptions();
      const data = this.mapData(dataset);
      const shownSettings = this.getShownSettings();
      const missingColumns = this.getMissingSelection();
      const selectionInternal = this.getSelection(selection);

      const tellWSSomething = (msg) => {
        this.props.tellWSSomething(msg);
      };

      // compose filtered indices
      let filteredIndices = [];
      if (view.settings.filter) {
        view.settings.filter.forEach((f) => {
          const cTag = colorTags.find((c) => c.id === f);
          if (!cTag) {
            return;
          }
          filteredIndices = filteredIndices.concat(cTag.itemIndices);
        });

        const s = new Set(filteredIndices);
        filteredIndices = Array.from(s);
      }

      // Add the ViewWrapper to the DOM
      return (
        <div className="view-container">
          <Popup
            trigger={
              <Button
                size="mini"
                icon="remove"
                onClick={() => this.onDeleteClick(id)}
              />
            }
            content="Delete"
            // disabled
            size="small"
          />
          <Popup
            trigger={
              <Button
                size="mini"
                icon="configure"
                onClick={() => this.show()}
              />
            }
            content="Configure"
            size="small"
          />

          <Popup
            trigger={
              <Button
                size="mini"
                icon="copy"
                onClick={() => this.onDuplicateClick(id, view)}
                style={{ marginRight: '20px' }}
              />
            }
            content="Duplicate"
            size="small"
          />
          {customButtons.map((cb, index) => {
            if (cb.type == 'color') {
              return (
                <Popup
                  key={index}
                  trigger={
                    <input
                      id={cb.name + view.id}
                      type="color"
                      style={{ width: '25px', marginLeft: '2px' }}
                      defaultValue="#ff0000"
                    ></input>
                  }
                  content={cb.text}
                  size="small"
                />
              );
            } else if (cb.type == 'number') {
              return (
                <Popup
                  key={index}
                  trigger={
                    <input
                      id={cb.name + view.id}
                      type="number"
                      step={cb.step}
                      min={cb.min || 0}
                      max={cb.max || 100}
                      style={{ width: '40px', marginLeft: '2px' }}
                      defaultValue={cb.defVal || 0}
                    ></input>
                  }
                  content={cb.text}
                  size="small"
                />
              );
            } else if (cb.type == 'list') {
              return (
                <Popup
                  key={index}
                  trigger={
                    <select
                      id={cb.name + view.id}
                      defaultValue={cb.options[0].value}
                    >
                      {cb.options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.text}
                        </option>
                      ))}
                    </select>
                  }
                  content={cb.text}
                  size="small"
                />
              );
            } else {
              return (
                <Popup
                  key={index}
                  trigger={
                    <Button
                      id={cb.name + view.id}
                      className="ui custom-btn-color button"
                      style={{ border: '1px solid gray' }}
                      size="mini"
                      icon={cb.icon}
                    />
                  }
                  content={cb.text}
                  size="small"
                />
              );
            }
          })}

          {/* Last, so that the other buttons stay where they are */}
          {freeMobilityEnabled && (
            <Popup
              trigger={
                <Button
                  className="the-drag-handle"
                  size="mini"
                  icon="arrows alternate"
                />
              }
              content="Move"
              size="small"
            />
          )}

          <DevStage stage={devStage} version={version} />

          <AboutInfoModal
            compName={view.name}
            description={description}
            devInfo={devInfo}
            manual={manual}
            superInfo={superInfo}
            academicInfo={academicInfo}
          />

          <WrappedComponent
            data={data || []}
            {...settings}
            {...shownSettings}
            properties={view.properties}
            selectedIndices={selectionInternal}
            id={view.id}
            originalOptions={defaultOptions}
            colorTags={colorTags}
            filteredIndices={filteredIndices}
            onSelectedIndicesChange={(indices) =>
              this.handleSelectionChange(indices)
            }
            showMessage={actions.showMessage}
            isPropSheetOpen={propSheetOpen}
            actions={actions}
            tellWSSomething={tellWSSomething}
          />

          <Modal
            open={propSheetOpen}
            onClose={this.close}
            onMouseDown={(e) => e.stopPropagation()}
          >
            {' '}
            {/* FORTEST: [onMouseDown={ e => e.stopPropagation() }] */}
            <ModalHeader>
              {view.name} {`[${view.id}]`}
            </ModalHeader>
            <ModalContent>
              {/* The form clears what was selected, without telling why */}
              {missingColumns.length > 0 && (
                <div className="ui warning message">
                  The data source has no column {quote(missingColumns)}. Select
                  other columns, or press Cancel to keep the settings for the
                  data source that the view was made with.
                </div>
              )}
              <SettingForm
                dataset={dataset}
                initialValues={shownSettings}
                enableReinitialize
                defaultOptions={defaultOptions}
                ref={(form) => {
                  this.formReference = form;
                }}
                onSubmit={this.onFormSubmit}
                columns={columnOptions}
                targetId={id}
                colorTags={colorTags}
                onModelSave={this.handleModelSave}
                isLoggedIn={isLoggedIn}
                actions={actions}
              />
            </ModalContent>
            <ModalActions>
              <Button negative onClick={() => this.close()}>
                Cancel
              </Button>
              <Button positive content="Submit" onClick={this.onSubmitClick} />
            </ModalActions>
          </Modal>
        </div>
      );
    }
  }

  ViewWrapper.propTypes = {
    dataset: PropTypes.object.isRequired,
  };

  return ViewWrapper;
}
//-------------------------------------------------------------------------------------------------
