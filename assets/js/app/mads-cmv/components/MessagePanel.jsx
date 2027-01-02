/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: This is a 'Form Field' React Component (used in data editing/displaying forms)
//              of the Custom 'Message Panel' type
// ------------------------------------------------------------------------------------------------
// Notes: 'Form Fields' are component used inside all forms for editing and viewing connected data.
//        'Message Panel' is a modal message box for displaying a message that afterwards can be
//        closed and dismissed.
// ------------------------------------------------------------------------------------------------
// References: React & semantic-ui-react Libs
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React, { Component } from 'react';
import { Button } from 'semantic-ui-react';
import { Modal, ModalActions, ModalContent, ModalHeader } from './ui/Modal';

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The Component Class
//-------------------------------------------------------------------------------------------------
class MessagePanel extends Component {
  handleDismiss = () => {
    const { onDismiss } = this.props;
    onDismiss();
  };

  handleConfirm = () => {
    const { onConfirm } = this.props;
    onConfirm();
  };

  render() {
    const { messageOpen, header, content, type } = this.props;
    const isWorkspaceDataChanged = type === 'workspace-data-changed';

    return (
      <Modal size="small" open={messageOpen}>
        <ModalHeader>{header}</ModalHeader>

        <ModalContent>{content}</ModalContent>

        <ModalActions>
          {isWorkspaceDataChanged ? (
            <>
              <Button onClick={this.handleDismiss}>No</Button>
              <Button primary onClick={this.handleConfirm}>
                Yes, load updated data
              </Button>
            </>
          ) : (
            <Button primary onClick={this.handleDismiss}>
              Dismiss
            </Button>
          )}
        </ModalActions>
      </Modal>
    );
  }
}

export default MessagePanel;
