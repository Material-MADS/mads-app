/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: This is the Redux Component for the 'CmvBase' feature/module
// ------------------------------------------------------------------------------------------------
// Notes: 'CmvBase' is the main workspace area of the analysis page that provides us with
//        possibilities that allows us to add different views (visualization components) in order
//        to study the selected data.
// ------------------------------------------------------------------------------------------------
// References: React, prop-types Libs, ColorTags and AddView Containers,
//             and ViewCatalog (available vizualisation components)
=================================================================================================*/

//-------------------------------------------------------------------------------------------------
// Load required libraries
//-------------------------------------------------------------------------------------------------
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import ResizeObserver from 'rc-resize-observer';
import PropTypes from 'prop-types';

import ColorTags from '../../containers/ColorTags';
import AddViewButton from '../../containers/AddView';
import { Button } from 'semantic-ui-react';
import { config } from '../Views/ViewCatalog';

import { createNewId } from '../compUtils';
import createView from '../Views/factory';
import {
  COLUMNS,
  GAP,
  dropView,
  ROW_HEIGHT,
  isPlaced,
  placeViews,
  resizedExtent,
  resizedUnits,
  sortViews,
  sizeInUnits,
} from '../../operations/layout';

import './style.css';

import ReactGridLayout, { WidthProvider } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

const GridLayout = WidthProvider(ReactGridLayout);

//-------------------------------------------------------------------------------------------------
// Component Global Variables
//-------------------------------------------------------------------------------------------------
const border = { borderWidth: '1px', borderStyle: 'dashed' };

//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The Component Function
//-------------------------------------------------------------------------------------------------
export default function CmvBase({
  views,
  actions,
  dataset,
  selectedDataSource,
  selection,
  colorTags,
  userInfo,
  showMessage,
}) {
  const gridArea = useRef(null);
  const [borderVisibility, setBorderVisibility] = useState(false);
  const [mobilityEnabling, setMobilityEnabling] = useState(false);

  const handleBVClick = (e) => {
    setBorderVisibility(!borderVisibility);
  };

  const columnWidth = () => gridArea.current.offsetWidth / COLUMNS;

  // The room that every view takes now
  const measureViews = () =>
    Object.fromEntries(
      views.map(({ id }) => {
        const { offsetWidth: width = 0, offsetHeight: height = 0 } =
          gridArea.current.querySelector(`[id="${id}"] > .view-container`) ??
          {};
        return [id, sizeInUnits({ width, height }, columnWidth())];
      })
    );

  const startMoving = () => {
    // The grid must not be drawn before it knows the positions.
    flushSync(() => actions.updateLayout(placeViews(views, measureViews())));
    setMobilityEnabling(true);
  };

  // The grid only shows the positions that the views have in the store. It
  // takes them again, also when they are the same as before, when this changes.
  const [revision, setRevision] = useState(0);

  const storedSizes = () =>
    Object.fromEntries(
      views.map(({ id, rgl }) => [id, { w: rgl.w, h: rgl.h }])
    );

  const showLayout = (layout) => {
    actions.updateLayout(layout);
    setRevision((n) => n + 1);
  };

  // Place a view that was added, and close the gap of one that was removed.
  useLayoutEffect(() => {
    if (!mobilityEnabling) return;
    const sorted = [
      ...sortViews(views.filter(isPlaced)),
      ...views.filter((view) => !isPlaced(view)),
    ];
    const sizes = Object.fromEntries(
      views.map(({ id, rgl }) => [id, { w: rgl?.w ?? 300, h: rgl?.h ?? 300 }])
    );
    const layout = placeViews(sorted, sizes);
    const isMoved = ({ id, rgl }) => {
      const { x, y } = layout.find(({ i }) => i === id);
      return x !== rgl?.x || y !== rgl?.y;
    };
    if (views.some(isMoved)) actions.updateLayout(layout);
  }, [views, mobilityEnabling, actions]);

  // The charts change their size when they are drawn or get new settings, and
  // the columns when the window does. A chart is small until it is drawn, so
  // wait until the sizes stay the same.
  const makeRoom = useRef(null);
  makeRoom.current = () => {
    if (!mobilityEnabling || !views.every(isPlaced)) return;
    const sizes = measureViews();
    if (
      views.some(
        ({ id, rgl }) => rgl.w !== sizes[id].w || rgl.h !== sizes[id].h
      )
    )
      actions.updateLayout(placeViews(sortViews(views), sizes));
  };
  const roomTimer = useRef(null);
  const sizeChanged = () => {
    clearTimeout(roomTimer.current);
    roomTimer.current = setTimeout(() => makeRoom.current(), 300);
  };
  useEffect(() => () => clearTimeout(roomTimer.current), []);

  // The grid first puts all views at the top left. Do not show how they move
  // from there to their places.
  const [animated, setAnimated] = useState(false);
  useEffect(() => {
    setAnimated(false);
    if (!mobilityEnabling) return undefined;
    const timer = setTimeout(() => setAnimated(true), 500);
    return () => clearTimeout(timer);
  }, [mobilityEnabling]);

  const stopMoving = () => {
    actions.sortViews();
    setMobilityEnabling(false);
  };

  // Some charts only draw themselves again when they are made again.
  const tellWSSomething = (msg) => {
    if (msg.reloadWS) {
      // Not at once: the charts ask for this while they are being drawn.
      setTimeout(() => {
        if (!mobilityEnabling) startMoving();
        setTimeout(stopMoving, 100);
      });
    }
  };

  const handleMEClick = () => {
    if (mobilityEnabling) stopMoving();
    else startMoving();
  };

  const duplicateView = (id, view) => {
    const index = views.findIndex((v) => v.id === id) + 1;
    const newSettings = { ...view.settings, isDupli: true };
    const newId = createNewId(views);
    const newView = createView(view.type, newId, newSettings);
    actions.addView(newView, index);
    if (mobilityEnabling) {
      // Next to the original, and the others after it
      const shown = sortViews(views);
      shown.splice(shown.findIndex((v) => v.id === id) + 1, 0, newView);
      const sizes = measureViews();
      sizes[newId] = sizes[id];
      actions.updateLayout(placeViews(shown, sizes));
    }
  };

  // Shows where the view would go. It changes the page and not the state, so
  // that the charts are not drawn again.
  const markDrop = ({ id, side } = {}) => {
    [...gridArea.current.querySelectorAll('[data-drop]')].forEach((marked) =>
      marked.removeAttribute('data-drop')
    );
    if (id)
      gridArea.current
        .querySelector(`[id="${id}"].react-grid-item`)
        ?.setAttribute('data-drop', side);
  };

  const viewIsDragged = (layout, itemBefore, item) =>
    markDrop(dropView(views, item.i, item));

  const viewWasDropped = (layout, itemBefore, item) => {
    markDrop();
    showLayout(placeViews(dropView(views, item.i, item).views, storedSizes()));
  };

  const resizeWasDone = (newLayout, itemBefore, itemAfter) => {
    const { settings } = views.find((v) => v.id === itemAfter.i);
    const { w, h } = resizedUnits(itemBefore, itemAfter, columnWidth());
    const extent = resizedExtent(
      settings.options?.extent,
      {
        width: itemBefore.w * columnWidth() - GAP,
        height: itemBefore.h * ROW_HEIGHT - GAP,
      },
      [(w - itemBefore.w) * columnWidth(), (h - itemBefore.h) * ROW_HEIGHT]
    );
    actions.updateView(itemAfter.i, {
      ...settings,
      options: { ...settings.options, extent },
    });
    showLayout(
      placeViews(sortViews(views), {
        ...storedSizes(),
        [itemAfter.i]: { w, h },
      })
    );
  };

  const gridItem = (view) => ({
    x: 0,
    y: 0,
    w: 300,
    h: 300,
    minW: 150,
    minH: 150,
    ...view.rgl,
    ...view.rglRules,
    i: view.id,
    revision,
  });

  const viewContainers = views.map((view) => {
    const componentDef = config.find((c) => view.type === c.type);
    if (componentDef) {
      const View = componentDef.component;

      const getTheViewDom = () => (
        <View
          key={view.id}
          id={view.id}
          freeMobilityEnabled={mobilityEnabling}
          view={view}
          dataset={dataset}
          selectedDataSource={selectedDataSource}
          selection={selection}
          colorTags={colorTags}
          removeView={actions.removeViewData}
          defaultOptions={componentDef.settings.options}
          customButtons={componentDef.customBtns || []}
          duplicateView={duplicateView}
          updateView={actions.updateView}
          updateSelection={actions.updateSelection}
          actions={actions}
          isLoggedIn={userInfo.isLoggedIn}
          version={componentDef.version}
          devStage={componentDef.devStage}
          tellWSSomething={tellWSSomething}
          devInfo={componentDef.devInfo || []}
          superInfo={componentDef.supervisors || []}
          academicInfo={componentDef.academicInfo || []}
          description={componentDef.description || ''}
          manual={componentDef.manual || ''}
        />
      );

      return (
        <div
          id={view.id}
          style={{
            ...border,
            borderColor: borderVisibility ? 'gray' : 'transparent',
          }}
          key={view.id}
        >
          {mobilityEnabling ? (
            <ResizeObserver onResize={sizeChanged}>
              {getTheViewDom()}
            </ResizeObserver>
          ) : (
            getTheViewDom()
          )}
        </div>
      );
    }
  });

  return (
    <div>
      <div className="base-container">
        <ColorTags />
        <Button
          toggle
          active={mobilityEnabling}
          onClick={handleMEClick}
          style={{ marginTop: '5px', marginLeft: '0px', marginRight: '20px' }}
        >
          Enable Mobility
        </Button>
        {mobilityEnabling && (
          <div style={{ display: 'inline' }}>
            <Button
              toggle
              active={borderVisibility}
              onClick={handleBVClick}
              style={{
                marginTop: '5px',
                marginLeft: '0px',
                marginRight: '20px',
              }}
            >
              Show Border
            </Button>
            <AddViewButton views={views} userInfo={userInfo} />
          </div>
        )}
      </div>

      <div className="ui divider" />

      <ResizeObserver onResize={sizeChanged}>
        <div
          ref={gridArea}
          className={mobilityEnabling ? 'grid-container' : 'base-container'}
        >
          {mobilityEnabling ? (
            <GridLayout
              cols={COLUMNS}
              rowHeight={ROW_HEIGHT}
              margin={[0, 0]}
              className={`layout ${animated ? '' : 'still'}`}
              measureBeforeMount
              layout={views.map(gridItem)}
              // The others stay where they are until the view is dropped.
              allowOverlap
              preventCollision
              onDrag={viewIsDragged}
              onDragStop={viewWasDropped}
              style={{
                ...border,
                borderColor: borderVisibility ? 'blue' : 'transparent',
              }}
              // isResizable={true}
              onResizeStop={resizeWasDone}
              draggableHandle={'.the-drag-handle'}
            >
              {viewContainers}
            </GridLayout>
          ) : (
            viewContainers
          )}
          {!mobilityEnabling && (
            <AddViewButton views={views} userInfo={userInfo} />
          )}
        </div>
      </ResizeObserver>
    </div>
  );
}
//-------------------------------------------------------------------------------------------------

CmvBase.propTypes = {
  views: PropTypes.arrayOf(PropTypes.any),
  actions: PropTypes.objectOf(PropTypes.any),
  dataset: PropTypes.objectOf(PropTypes.any),
  selection: PropTypes.arrayOf(PropTypes.number),
  colorTags: PropTypes.arrayOf(PropTypes.any),
};

CmvBase.defaultProps = {
  views: [],
  actions: {},
  dataset: {},
  selection: [],
  colorTags: [],
};
