import React, {
  cloneElement,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  autoUpdate,
  flip,
  limitShift,
  offset as moveBy,
  shift,
  useFloating,
} from '@floating-ui/react-dom';
import classNames from 'classnames';

// Explanations beside something in the page. They make the elements that the
// stylesheet of Semantic UI expects; Floating UI finds the place for them.

const placements = {
  'top center': 'top',
  'top left': 'top-start',
  'top right': 'top-end',
  'bottom center': 'bottom',
  'bottom left': 'bottom-start',
  'bottom right': 'bottom-end',
  'right center': 'right',
  'left center': 'left',
};
const positions = Object.fromEntries(
  Object.entries(placements).map(([position, placement]) => [
    placement,
    position,
  ])
);

const noOffset = () => [0, 0];

const OPEN_DELAY = 50;
const CLOSE_DELAY = 70;

function Box({
  anchor,
  boxRef,
  children,
  id,
  offset,
  onMouseEnter,
  onMouseLeave,
  position = 'top left',
  size,
  style,
  wide,
}) {
  const latestOffset = useRef(offset);
  const { floatingStyles, placement, refs, update } = useFloating({
    placement: placements[position],
    elements: { reference: anchor },
    whileElementsMounted: autoUpdate,
    middleware: offset
      ? [
          moveBy(({ rects }) => {
            const [crossAxis, mainAxis] = latestOffset.current(rects.floating);
            return { mainAxis, crossAxis };
          }),
          flip(),
          shift({ limiter: limitShift() }),
        ]
      : [flip()],
  });

  // Floating UI compares functions by their text, so it does not notice an
  // offset that only uses other values.
  useLayoutEffect(() => {
    latestOffset.current = offset;
    if (offset) update();
  }, [offset, update]);

  return createPortal(
    // The outer element gets the place, as the stylesheet gives the inner one
    // a margin for the arrow.
    <div
      ref={(node) => {
        refs.setFloating(node);
        if (boxRef) boxRef.current = node;
      }}
      style={{
        ...floatingStyles,
        display: 'flex',
        zIndex: style?.zIndex ?? 1900, // as .ui.popup, so above the dialogs
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
    >
      <div
        id={id}
        className={classNames(
          'ui',
          positions[placement],
          size,
          { very: wide === 'very', wide },
          'popup transition visible'
        )}
        style={{ left: 'auto', right: 'auto', position: 'initial', ...style }}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

/**
 * An explanation of its trigger, an element that takes the events of the mouse.
 * It is shown while the mouse is on the trigger, or after a click on it. With
 * hoverable, the mouse can go on to the explanation, to use a link in it.
 */
export function Popup({ children, content, hoverable, trigger, ...boxProps }) {
  // The element of the trigger while the popup is open
  const [anchor, setAnchor] = useState(null);
  const box = useRef(null);
  const timer = useRef();
  const after = (delay, action) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(action, delay);
  };
  const closeSoon = () => after(CLOSE_DELAY, () => setAnchor(null));

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!anchor) return undefined;
    const closeNow = () => {
      clearTimeout(timer.current);
      setAnchor(null);
    };
    const onClick = ({ target }) => {
      if (!anchor.contains(target) && !box.current?.contains(target)) {
        closeNow();
      }
    };
    const onKeyDown = ({ key }) => {
      if (key === 'Escape') closeNow();
    };
    // Before the handlers in the page, as an open list stops its events
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKeyDown, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKeyDown, true);
    };
  }, [anchor]);

  return (
    <>
      {cloneElement(trigger, {
        onClick: (event, ...rest) => {
          trigger.props.onClick?.(event, ...rest);
          const { currentTarget } = event;
          clearTimeout(timer.current);
          setAnchor((opened) => (opened ? null : currentTarget));
        },
        onMouseEnter: (event, ...rest) => {
          trigger.props.onMouseEnter?.(event, ...rest);
          const { currentTarget } = event;
          after(OPEN_DELAY, () => setAnchor(currentTarget));
        },
        onMouseLeave: (event, ...rest) => {
          trigger.props.onMouseLeave?.(event, ...rest);
          closeSoon();
        },
      })}
      {anchor && (
        <Box
          {...boxProps}
          anchor={anchor}
          boxRef={box}
          onMouseEnter={
            hoverable ? () => clearTimeout(timer.current) : undefined
          }
          onMouseLeave={hoverable ? closeSoon : undefined}
        >
          {children ??
            (isValidElement(content) ? (
              content
            ) : (
              <div className="content">{content}</div>
            ))}
        </Box>
      )}
    </>
  );
}

/**
 * A box over a chart, which the chart opens and closes. offset tells from the
 * size of the box how far to move it to the right and upwards.
 */
export const InfoBox = ({ anchor, offset = noOffset, open, ...boxProps }) =>
  open ? <Box {...boxProps} anchor={anchor.current} offset={offset} /> : null;
