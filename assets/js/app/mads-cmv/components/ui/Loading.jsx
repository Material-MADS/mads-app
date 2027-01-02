import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

// Messages while something is not ready. They make the elements that the
// stylesheet of Semantic UI expects.

/** Covers the element around it. */
export const Loading = ({ children }) => (
  <div className="ui active dimmer">
    <div className="content">
      <div className="ui indeterminate text loader">{children}</div>
    </div>
  </div>
);

/** Covers the page, which does not scroll meanwhile. */
export function PageLoading({ children }) {
  useEffect(() => {
    const { classList } = document.body;
    classList.add('dimmable', 'dimmed');
    return () => {
      // An open dialog still needs them, and removes them itself.
      if (!document.querySelector('body > .modals.dimmer'))
        classList.remove('dimmable', 'dimmed');
    };
  }, []);

  return createPortal(
    <div className="ui active page dimmer">
      <div className="content">
        <div className="ui huge text loader">{children}</div>
      </div>
    </div>,
    document.body
  );
}
