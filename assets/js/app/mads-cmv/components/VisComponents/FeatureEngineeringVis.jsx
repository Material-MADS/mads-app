/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors:Yoshiki Hasukawa (Student Developer and Component Design) [2024]
//　　　　　 Mikael Nicander Kuwahara (Lead Developer) [2021-]
// ________________________________________________________________________________________________
// Description: This is the React Component for the Visualization View of the
//              'FeatureEngineering' module
// ------------------------------------------------------------------------------------------------
// Notes: 'FeatureEngineering' is a component that makes amazing things.
// ------------------------------------------------------------------------------------------------
// References: React & prop-types Libs, 3rd party jquery, internal support methods fr. VisCompUtils
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React, { useState, useEffect, useRef } from 'react';
import { Loading } from '../ui/Loading';
import { Button } from '../ui/Button';
import { InfoSign } from '../ui/InfoSign';
import { Modal, ModalActions, ModalContent, ModalHeader } from '../ui/Modal';
import PropTypes from 'prop-types';

import $ from 'jquery';

import csvinput from './images/featureEngineering/csvinput.png';
import csvoutput from './images/featureEngineering/csvoutput.png';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Default Options / Settings
//-------------------------------------------------------------------------------------------------
const defaultOptions = {
  title: 'Empty Feature Engineering',
  extent: { width: 400, height: 300 },
};

//-------------------------------------------------------------------------------------------------
// The function which download csv File
const csvDownload = (csvData, fileName) => {
  //Download
  const link = document.createElement('a');
  link.setAttribute(
    'href',
    'data:text/csv;charset=utf-8,' + encodeURIComponent(csvData)
  );
  link.setAttribute('target', '_blank');
  link.setAttribute('download', fileName);
  link.click();
  try {
    document.body.removeChild(link);
  } catch (error) {}
};

// This Visualization Component Creation Method
//-------------------------------------------------------------------------------------------------
export default function FeatureEngineering({ data, options, id }) {
  const [disabled, setdisabled] = useState(true);
  const [open, setOpen] = useState(false); //manage Modal of Reault data
  // Initiation of the VizComp
  let internalOptions = { ...defaultOptions, ...options };

  //Buttun Clicked Funtuion
  const downloadButtonClick = () => {
    //generate csv dataset
    let csv = data.header.join(',') + '\n';
    Object.keys(data.data).forEach((key) => {
      csv += data.data[key].join(',') + '\n';
    });
    // console.log(csv)

    //fileName
    const fileName = 'Feature_Engineering';
    // console.log(fileName)

    csvDownload(csv, fileName);
  };

  const baseDesctriptorsButtonClick = () => {
    const basedescriptors = data.base_descriptors;
    if (basedescriptors && basedescriptors.length !== 0) {
      const csvData = basedescriptors.join(',');
      const fileName = 'base_descriptors.csv';
      csvDownload(csvData, fileName);
    }
  };

  // Create the VizComp based on the incomming parameters
  const createChart = () => {
    if (data.data && data.base_descriptors && data.base_descriptors !== 0) {
      setdisabled(false);
    }
  };

  // Clear away the VizComp
  const clearChart = () => {
    /* Called when component is deleted */
  };

  // Only called at init and set our final exit function
  useEffect(() => {
    return () => {
      clearChart();
    };
  }, []);

  // Recreate the chart if the data and settings change
  useEffect(() => {
    createChart();
  }, [data, options]);

  // Add the VizComp to the DOM
  return (
    <div
      style={{
        width: internalOptions.extent.width,
        height: internalOptions.extent.height,
        overflow: 'hidden',
        boxSizing: 'border-box',
      }}
    >
      <h2
        className="ui header"
        style={{ margin: '15px auto 30px auto', textAlign: 'center' }}
      >
        Feature Engineering( id: {id})
      </h2>
      <div className="ui centered grid">
        <div className="centered three column row">
          <div className="center aligned middle aligned column">
            <h4 className="ui header">Result Data</h4>
          </div>
          <div className="justified middle aligned column">
            <Button disabled={disabled} onClick={downloadButtonClick}>
              Download
            </Button>
          </div>
          <div className="justified middle aligned column">
            <Button disabled={disabled} onClick={() => setOpen(true)}>
              View
            </Button>
            <Modal
              basic
              onClose={() => setOpen(false)}
              open={open}
              size="fullscreen"
            >
              <ModalContent scrolling>
                <ViewTable dataset={data} />
              </ModalContent>
              <ModalActions>
                <Button negative onClick={() => setOpen(false)}>
                  Close
                </Button>
              </ModalActions>
            </Modal>
          </div>
        </div>
        <div className="centered two column row">
          <div className="center aligned middle aligned column">
            <h4 className="ui header" style={{ display: 'inline-block' }}>
              Base Descriptors{' '}
              <InfoSign
                content='In this csv file, feature columns list is included. Download this csv file if you use "MonteCat" with data source of data management. '
                size="mini"
              />
            </h4>
          </div>
          <div className="justified middle aligned column">
            <Button disabled={disabled} onClick={baseDesctriptorsButtonClick}>
              Download
            </Button>
          </div>
          <div className="column" />
        </div>
      </div>
      <div>Feature Engineering id : {id}</div>
      <CSVFileModal
        image={csvinput}
        title={'Input CSV File Data Requirements Format'}
        attr={'#inputcsvfile' + id}
      />
      <CSVFileModal
        image={csvoutput}
        title={'Output CSV File Data Format'}
        attr={'#outputcsvfile' + id}
      />
    </div>
  );
}
//-------------------------------------------------------------------------------------------------

//Modal component of csv file format and csv file output
const CSVFileModal = ({ image, title, attr }) => {
  const [open, setOpen] = useState(false);
  const rootNode = useRef(null);

  useEffect(() => {
    const viewWrapperCustomButton = $(rootNode.current)
      .parent()
      .parent()
      .parent()
      .find(attr);
    viewWrapperCustomButton.off('click');
    viewWrapperCustomButton.on('click', function () {
      setOpen(true);
    });
    return () => {
      viewWrapperCustomButton.off('click');
    };
  }, []);

  return (
    <div>
      <Modal onClose={() => setOpen(false)} open={open} size="large">
        <ModalHeader>{title}</ModalHeader>
        <ModalContent
          image
          style={{ display: 'flex', justifyContent: 'center' }}
        >
          <div className="ui huge image">
            <img src={image} />
          </div>
        </ModalContent>
        <ModalActions>
          <Button negative onClick={() => setOpen(false)}>
            Close
          </Button>
        </ModalActions>
      </Modal>
      <div ref={rootNode} />
    </div>
  );
};

//This is a component which show result data as table
//This is a component which show result data as table
const ViewTable = ({ dataset }) => {
  // console.log(dataset)
  const { header, data } = dataset;
  const [isLoading, setIsLoadting] = useState(true);

  useEffect(() => {
    let timeoutId = setTimeout(() => {
      setIsLoadting(false);
    }, 50);
    return () => {
      clearTimeout(timeoutId);
    };
  }, []);

  return (
    <div>
      {isLoading ? (
        <Loading>Preparing Table</Loading>
      ) : (
        <table className="ui celled compact table">
          <thead>
            <tr>
              <th>#</th>
              {header.map((cell, index) => (
                <th key={index}>{cell}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Object.keys(data).map((key) => (
              <tr key={key}>
                <td>{key}</td>
                {data[key].map((cell, cellIndex) => (
                  <td key={cellIndex}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

//-------------------------------------------------------------------------------------------------
// This Visualization Component's Allowed and expected Property Types
//-------------------------------------------------------------------------------------------------
FeatureEngineering.propTypes = {
  data: PropTypes.shape({}),
  descriptorColumns: PropTypes.array,
  targetColumns: PropTypes.array,
  firstOrderDescriptors: PropTypes.array,
  options: PropTypes.shape({
    extent: PropTypes.shape({
      width: PropTypes.number,
      height: PropTypes.number,
    }),
  }),
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// This Visualization Component's default initial start Property Values
//-------------------------------------------------------------------------------------------------
FeatureEngineering.defaultProps = {
  data: {},
  descriptorColumns: [],
  targetColumns: [],
  firstOrderDescriptors: [],
  options: defaultOptions,
};
//-------------------------------------------------------------------------------------------------
