import React from 'react';
import { Popup } from './Popup';

/**
 * A sign beside the name of a field, with an explanation of it. With href it is
 * also a link to a page with more.
 */
export const InfoSign = ({ href, ...popupProps }) => (
  <Popup
    size="small"
    trigger={
      <span style={{ fontSize: '14px', color: 'blue' }}>
        {href ? (
          <a
            className="infohelp"
            href={href}
            target="_blank"
            rel="noopener noreferrer"
          >
            ⓘ
          </a>
        ) : (
          'ⓘ'
        )}
      </span>
    }
    {...popupProps}
  />
);
