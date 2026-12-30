import React from 'react';
import { Provider } from 'react-redux';
import { combineReducers, createStore } from 'redux';
import 'semantic-ui-css/semantic.min.css';
import '../assets/js/jquery-global';
import * as reducers from '../assets/js/app/mads-cmv/reducers';

export default {
  // Some views read the selected data source from the store.
  decorators: [
    (Story) => (
      <Provider store={createStore(combineReducers(reducers))}>
        <Story />
      </Provider>
    ),
  ],
};
