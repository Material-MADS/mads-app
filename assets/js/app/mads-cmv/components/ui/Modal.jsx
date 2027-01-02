import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import classNames from 'classnames';

// Dialogs over the page. They make the elements that the stylesheet of
// Semantic UI expects.

// The open dialogs, the uppermost last. They can be anywhere in the React tree
// (a message comes from another place than the settings below it), so the order
// in which they opened tells which one is on top.
const opened = [];
const isOnTop = (dialog) => opened.at(-1) === dialog;

// One listener for all: with one for each dialog, the next one would find
// itself on top as soon as the first is closed, and close too.
const onKeyDown = (event) => {
  // While text is composed, Escape belongs to the input method.
  if (event.key !== 'Escape' || event.isComposing) return;
  opened.at(-1).close(event);
};

const update = () => {
  const { classList } = document.body;
  const isOpen = opened.length > 0;
  classList.toggle('dimmable', isOpen);
  classList.toggle('dimmed', isOpen);
  classList.toggle(
    'scrolling',
    opened.some((dialog) => dialog.scrolling)
  );
  if (isOpen) document.addEventListener('keydown', onKeyDown);
  else document.removeEventListener('keydown', onKeyDown);
};

// The room above and below a dialog, as in Semantic UI.
const PADDING = 50;

function OpenModal({
  basic,
  children,
  className,
  onClose,
  size,
  ...otherProps
}) {
  const around = useRef(null);
  const box = useRef(null);
  const close = useRef(onClose);
  const pressedAround = useRef(false);
  const [self] = useState(() => ({
    close: (event) => close.current?.(event),
    scrolling: false,
  }));
  const [scrolling, setScrolling] = useState(false);

  useEffect(() => {
    close.current = onClose;
  }, [onClose]);

  useLayoutEffect(() => {
    // The stylesheet has an important "display: block" for what is visible.
    around.current.style.setProperty('display', 'flex', 'important');

    opened.push(self);
    const measure = () => {
      const { height } = box.current.getBoundingClientRect();
      self.scrolling = height + 2 * PADDING >= window.innerHeight;
      setScrolling(self.scrolling);
      update();
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box.current);
    window.addEventListener('resize', measure);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      opened.splice(opened.indexOf(self), 1);
      update();
    };
  }, [self]);

  const isAround = (event) => event.target === around.current;

  return (
    <div
      ref={around}
      className="ui page modals dimmer transition visible active"
      // A click is beside the dialog only if it starts and ends there: after
      // selecting text with the mouse, the browser sends one from here too.
      onMouseDownCapture={(event) => {
        pressedAround.current = isAround(event);
      }}
      onMouseUpCapture={(event) => {
        pressedAround.current &&= isAround(event);
      }}
      onClick={(event) => {
        if (pressedAround.current && isAround(event) && isOnTop(self)) {
          self.close(event);
        }
      }}
    >
      <div
        {...otherProps}
        ref={box}
        className={classNames(
          'ui',
          size,
          { basic, scrolling },
          'modal transition visible active',
          className
        )}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * A dialog. Escape and a click beside it call onClose; without onClose it stays
 * until the page closes it.
 */
export const Modal = ({ open, ...props }) =>
  open ? createPortal(<OpenModal {...props} />, document.body) : null;

const part = (name, modifiers = []) => {
  const Part = ({ className, ...props }) => {
    const used = modifiers.filter((modifier) => props[modifier]);
    modifiers.forEach((modifier) => delete props[modifier]);
    return <div {...props} className={classNames(used, name, className)} />;
  };
  Part.displayName = `Modal(${name})`;
  return Part;
};

export const ModalHeader = part('header');
export const ModalContent = part('content', ['image', 'scrolling']);
export const ModalDescription = part('description');
export const ModalActions = part('actions');

/** A question with the answers OK and Cancel. */
export const Confirm = ({ content, onCancel, onConfirm, open }) => (
  <Modal open={open} onClose={onCancel} size="small">
    <ModalContent>{content}</ModalContent>
    <ModalActions>
      <button type="button" className="ui button" onClick={onCancel}>
        Cancel
      </button>
      <button type="button" className="ui primary button" onClick={onConfirm}>
        OK
      </button>
    </ModalActions>
  </Modal>
);
