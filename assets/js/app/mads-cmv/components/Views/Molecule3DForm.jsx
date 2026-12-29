/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
// ________________________________________________________________________________________________
// Description: This is the Settings Configuration Form for the 'Molecule3D' View,
//              driven by ReduxForm
// ------------------------------------------------------------------------------------------------
// Notes: 'Molecule3DForm' opens a customized form for the 'Molecule3D' visualization component
//        and allows the user to edit its look, feel and behavior in multiple ways.
// ------------------------------------------------------------------------------------------------
// References: React, ReduxForm and semantic-view-ui libs, Needed FormField components, 3rd party
//             lodash libs
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { Field, reduxForm, formValueSelector } from 'redux-form';
import { Button, Form } from 'semantic-ui-react';

import Input from '../FormFields/Input';
import inputTrad from '../FormFields/inputTraditional';
import TextArea from '../FormFields/TextArea';

import lookUpMolecule, { canLookUp, compoundUrl } from './pubChem';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
const formValue = formValueSelector('Molecule3D');
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The ReduxForm Module for this specific view and Visualisation Component
//-------------------------------------------------------------------------------------------------
const Molecule3DForm = (props) => {
  // parameters and such
  const {
    handleSubmit,
    initialValues,
    pristine,
    reset,
    submitting,
    columns,
    targetId,
    colorTags,
  } = props;

  const molStr = useSelector((state) => formValue(state, 'molStr'));
  const fileExt = useSelector((state) => formValue(state, 'fileExt'));
  const molUrl = useSelector((state) => formValue(state, 'molUrl'));

  const isLookable = useMemo(
    () => canLookUp(molStr, fileExt),
    [molStr, fileExt]
  );

  // The state of the lookup on PubChem: { isBusy }, { cid, hasName } or { message }.
  const [lookup, setLookup] = useState({});
  // Goes up with each file and lookup, so that a late answer or file is not used.
  const turn = useRef(0);
  useEffect(
    () => () => {
      turn.current += 1;
    },
    []
  );

  const lookUp = async () => {
    turn.current += 1;
    const thisTurn = turn.current;
    setLookup({ isBusy: true });
    let result;
    let message = 'PubChem does not know this molecule.';
    try {
      result = await lookUpMolecule(molStr);
    } catch (error) {
      console.warn('The lookup on PubChem failed:', error);
      message =
        error.status === 400
          ? 'PubChem could not read this structure.'
          : 'PubChem did not answer. Please try again later.';
    }
    if (thisTurn !== turn.current) return;
    if (!result) {
      setLookup({ message });
      return;
    }
    if (result.name) props.change('molName', result.name);
    props.change('molSmiles', encodeURIComponent(result.smiles));
    // Keep the source with the view, unless there is a link already.
    if (!molUrl) props.change('molUrl', compoundUrl(result.cid));
    setLookup({ cid: result.cid, hasName: !!result.name });
  };

  // input managers
  const fileChange = (e) => {
    var file = e.target.files[0]; // File object
    if (!file) return;
    // No lookup until the file is read: it would send the previous one.
    turn.current += 1;
    const thisTurn = turn.current;
    setLookup({ isBusy: true });
    var reader = new FileReader();

    reader.onloadend = function (evt) {
      if (thisTurn !== turn.current) return; // another file was chosen
      if (evt.target.error) {
        setLookup({ message: 'The file could not be read.' });
        return;
      }
      if (evt.target.readyState == FileReader.DONE) {
        // DONE == 2
        setLookup({});
        props.change('fileExt', file.name.split('.').pop().toLowerCase());
        props.change('molStr', evt.target.result);
        var trimmedMolStr = evt.target.result
          .toString()
          .replace(/\s/g, '')
          .toLowerCase();
        var formulaPos = trimmedMolStr.indexOf('<formula>');
        if (formulaPos != -1) {
          var formula = trimmedMolStr.substr(formulaPos + 9);
          formula = formula.substring(0, formula.indexOf('>'));
          props.change('molForm', formula.toUpperCase());
        } else {
          props.change('molForm', '');
          document.getElementsByName('molForm')[0].placeholder = '';
        }

        var csidPos = trimmedMolStr.indexOf('<csid>');
        if (csidPos != -1) {
          var csIdStr = trimmedMolStr.substr(csidPos + 6);
          csIdStr = csIdStr.substring(0, csIdStr.indexOf('$'));
          props.change(
            'molUrl',
            'http://www.chemspider.com/Chemical-Structure.' + csIdStr + '.html'
          );
        } else {
          props.change('molUrl', '');
          document.getElementsByName('molUrl')[0].placeholder = '';
        }
        props.change('molName', '');
        document.getElementsByName('molName')[0].placeholder = '';
        props.change('molSmiles', '');
      }
    };

    reader.readAsBinaryString(file);
  };

  // The form itself, as being displayed in the DOM
  return (
    <Form onSubmit={handleSubmit}>
      <Form.Group widths="equal">
        <Form.Field>
          <label>Background Color:</label>
          <Field
            fluid
            name="options.bkgCol"
            component={inputTrad}
            type="color"
          />
        </Form.Field>
        <Form.Field>
          <label>Text Color:</label>
          <Field
            fluid
            name="options.txtCol"
            component={inputTrad}
            type="color"
          />
        </Form.Field>
      </Form.Group>

      <hr />

      <Form.Field>
        <label>
          MOL, XYZ or CIF File:{' '}
          <Button
            as="label"
            htmlFor="file"
            type="button"
            color="blue"
            style={{
              fontSize: '14px',
              padding: '4px',
              fontWeight: 'bold',
              height: '22px',
              marginLeft: '5px',
            }}
          >
            Load File
          </Button>{' '}
          [Perhaps Use{' '}
          <a
            target="_blank"
            rel="noopener noreferrer"
            href="http://www.chemspider.com"
          >
            ChemSpider
          </a>{' '}
          for locating files]
        </label>
        <Field
          fluid
          name="molStr"
          component={Input}
          disabled={true}
          placeholder="CT1000292221
            3  2  0  0  0               999 V2000
              0.0021   -0.0041    0.0020 H   0  0  0  0  0  0  0  0  0  0  0  0
            -0.0110    0.9628    0.0073 O   0  0  0  0  0  0  0  0  0  0  0  0
              0.8669    1.3681    0.0011 H   0  0  0  0  0  0  0  0  0  0  0  0
            1  2  1  0  0  0  0
            2  3  1  0  0  0  0
          M  END
          "
        />
        <input
          type="file"
          id="file"
          style={{ display: 'none' }}
          onChange={fileChange}
        />
      </Form.Field>

      <Form.Field>
        <label>Chemical Name:</label>
        <Field fluid name="molName" component={Input} placeholder="Water" />
        <Button
          type="button"
          size="mini"
          color="blue"
          loading={!!lookup.isBusy}
          disabled={!!lookup.isBusy || !isLookable}
          onClick={lookUp}
        >
          Look up on PubChem
        </Button>
        <small>
          This sends the atoms and bonds of the molecule to PubChem (U.S.
          National Library of Medicine). For MOL files only.
        </small>
        <div role="status">
          {lookup.message}
          {lookup.cid && (
            <>
              Source:{' '}
              <a
                target="_blank"
                rel="noopener noreferrer"
                href={compoundUrl(lookup.cid)}
              >
                PubChem CID {lookup.cid}
              </a>
              .{' '}
              {lookup.hasName
                ? 'Please check the name.'
                : 'It has no name there.'}
            </>
          )}
        </div>
      </Form.Field>

      <Form.Field>
        <label>Chemical Formula:</label>
        <Field fluid name="molForm" component={Input} placeholder="H2O" />
      </Form.Field>

      <Form.Field>
        <label>Further Details URL:</label>
        <Field
          fluid
          name="molUrl"
          component={Input}
          placeholder="https://www.molinstincts.com/sdf-mol-file/water-sdf-CT1000292221.html"
        />
      </Form.Field>

      <input type="hidden" name="molSmiles" />
      <input type="hidden" name="fileExt" />

      <hr />
      <Form.Group widths="equal">
        <label>Extent:</label>

        <Field
          fluid
          name="options.extent.width"
          component={Input}
          placeholder="Width"
        />
        <Field
          fluid
          name="options.extent.height"
          component={Input}
          placeholder="Height"
        />
      </Form.Group>
    </Form>
  );
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Exporting and sharing this ReduxForm Module
//-------------------------------------------------------------------------------------------------
export default reduxForm({
  form: 'Molecule3D',
})(Molecule3DForm);
//-------------------------------------------------------------------------------------------------
