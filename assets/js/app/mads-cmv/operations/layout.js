/*=================================================================================================
// Project: CADS/MADS - An Integrated Web-based Visual Platform for Materials Informatics
//          Hokkaido University (2018)
//          Last Update: Q3 2023
// ________________________________________________________________________________________________
// Authors: Mikael Nicander Kuwahara (Lead Developer) [2021-]
//          Jun Fujima (Former Lead Developer) [2018-2021]
// ________________________________________________________________________________________________
// Description: The size and position of the views in the grid of react-grid-layout
// ------------------------------------------------------------------------------------------------
// Notes: 'Views' let us look at the data in various ways via multiple visualization components
// ------------------------------------------------------------------------------------------------
// References: None
=================================================================================================*/

// The units of the grid are about a pixel, so that the views stand where they stand without the grid.
// The height of a row and the space between two views are in pixels.
export const COLUMNS = 1200;
export const ROW_HEIGHT = 1;
export const GAP = 10;

//-------------------------------------------------------------------------------------------------
// The columns and rows that a view of this size (in pixels) needs
//-------------------------------------------------------------------------------------------------
export const sizeInUnits = ({ width, height }, columnWidth) => ({
  w: Math.min(Math.ceil((width + GAP) / columnWidth), COLUMNS),
  h: Math.ceil((height + GAP) / ROW_HEIGHT),
});
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The layout for views of these sizes: { [id]: { w, h } }. Fills the grid row by row, in the
// order of the list, like the page does when the views cannot be moved.
//-------------------------------------------------------------------------------------------------
export const placeViews = (views, sizes) => {
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  return views.map(({ id }) => {
    const { w, h } = sizes[id];
    if (x + w > COLUMNS) {
      y += rowHeight;
      x = 0;
      rowHeight = 0;
    }
    const item = { i: id, x, y, w, h };
    x += w;
    rowHeight = Math.max(rowHeight, h);
    return item;
  });
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// False for a view that was added, or never moved
//-------------------------------------------------------------------------------------------------
export const isPlaced = (view) => view.rgl?.x !== undefined;
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The views in the order of their positions. A view without a position was added after the
// others were moved, at the right place of the list, so the list is in order already.
//-------------------------------------------------------------------------------------------------
export const sortViews = (views) =>
  views.every(isPlaced)
    ? [...views].sort((a, b) => a.rgl.y - b.rgl.y || a.rgl.x - b.rgl.x)
    : [...views];
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// Where the view with this ID goes when it is dropped at the position { x, y }: before or after
// ("side") the view "id". "views" are all views in their new order.
//-------------------------------------------------------------------------------------------------
export const dropView = (views, droppedId, { x, y }) => {
  const sorted = sortViews(views);
  const dropped = sorted.find((view) => view.id === droppedId);
  const others = sorted.filter((view) => view !== dropped);
  const { rgl } = dropped;

  // The row is the last one that starts above the middle of the view. Below the last row is
  // below the middle of all its views.
  const isAbove = (view) => view.rgl.y <= y + Math.min(rgl.h, view.rgl.h) / 2;
  const rowY = Math.max(0, ...sorted.filter(isAbove).map((v) => v.rgl.y));
  const row = others.filter((view) => view.rgl.y === rowY);
  const isBelowAll = others.every((v) => v.rgl.y + v.rgl.h / 2 < y);

  // Compare the edge that goes ahead with the middle of the other views.
  const movesRight = rgl.y === rowY && x > rgl.x;
  const edge = movesRight ? x + rgl.w : x;
  const next = isBelowAll
    ? undefined
    : (row.find((view) => edge < view.rgl.x + view.rgl.w / 2) ??
      others.find((view) => view.rgl.y > rowY));

  const index = next ? others.indexOf(next) : others.length;
  const previous = others[index - 1];
  // Mark the view in the same row, if there is one.
  const isBefore = next && (next.rgl.y === rowY || previous?.rgl.y !== rowY);
  return {
    views: others.toSpliced(index, 0, dropped),
    id: (isBefore ? next : previous)?.id,
    side: isBefore ? 'before' : 'after',
  };
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The size setting of a chart after its view, which has the given size, was made larger by this
// many pixels. The setting is 0 or missing when the chart chooses its size itself.
//-------------------------------------------------------------------------------------------------
export const resizedExtent = (extent, viewSize, [moreWidth, moreHeight]) => {
  const changed = (old, shown, more) =>
    more ? Math.max(Math.round((Number(old) || shown) + more), 50) : old;
  return {
    ...extent,
    width: changed(extent?.width, viewSize.width, moreWidth),
    height: changed(extent?.height, viewSize.height, moreHeight),
  };
};
//-------------------------------------------------------------------------------------------------

//-------------------------------------------------------------------------------------------------
// The columns and rows of a view after it was resized. Less than 3 pixels is only how the grid
// rounds a size that was not changed.
//-------------------------------------------------------------------------------------------------
export const resizedUnits = (before, after, columnWidth) => ({
  w: Math.abs(after.w - before.w) * columnWidth < 3 ? before.w : after.w,
  h: Math.abs(after.h - before.h) * ROW_HEIGHT < 3 ? before.h : after.h,
});
//-------------------------------------------------------------------------------------------------
