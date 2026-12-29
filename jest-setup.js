/* eslint-disable import/no-extraneous-dependencies */

/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
=================================================================================================*/


//-------------------------------------------------------------------------------------------------
import enzyme from 'enzyme';
import Adapter from 'enzyme-adapter-react-16';

//-------------------------------------------------------------------------------------------------


//-------------------------------------------------------------------------------------------------
enzyme.configure({ adapter: new Adapter() });
window.MessageChannel = require('worker_threads').MessageChannel;
//-------------------------------------------------------------------------------------------------

// jsdom lacks these; 3Dmol.js needs them to load.
import { TextDecoder, TextEncoder } from 'util';
Object.assign(global, { TextDecoder, TextEncoder });
