// Bokeh shows column names, cells and tooltips as HTML in places. These helpers
// make it show them as text (see safeHtml.js).
import escape from 'lodash/escape';
import * as Bokeh from '@bokeh/bokehjs';
import { html, trusted } from './safeHtml';

/**
 * A formatter that shows each cell as text, in the color of the last color tag
 * that has its row. renderCell(value) may return other HTML for a cell.
 */
export const createCellFormatter = (colorTags = [], renderCell = escape) => {
  const colors = new Map();
  colorTags
    .filter(({ color }) => CSS.supports('color', color))
    .forEach(({ color, itemIndices }) =>
      itemIndices.forEach((i) => colors.set(i, color))
    );

  const formatter = new Bokeh.Tables.HTMLTemplateFormatter();
  // Not a template: Bokeh compiles those to code, and the colors are data.
  formatter.doFormat = (row, cell, value, column, item) => {
    if (value === null || value === undefined) return '';
    // Without a row when a column is measured.
    const color = colors.get(item?.__bkdt_internal_index__) || 'black';
    // prettier-ignore
    return html`<div style="color:${color}">${trusted(renderCell(value))}</div>`;
  };
  return formatter;
};

/** A table column whose header is text. */
export const createTableColumn = (field, options = {}) => {
  const column = new Bokeh.Tables.TableColumn({
    field,
    title: escape(field),
    ...options,
  });
  // To fit a column to its cells, SlickGrid puts the bare value of the widest
  // one in the page as HTML. Make it measure what the formatter returns.
  const toColumn = column.toColumn.bind(column);
  column.toColumn = () => ({
    ...toColumn(),
    autoSize: { widthEvalMode: 'HTML' },
  });
  return column;
};

/**
 * A drawing made by the server (smiles_table.py, which sets this size), as a
 * picture: scripts in a picture do not run. Any other cell is text.
 */
export const renderDrawing = (value) =>
  `${value}`.startsWith('<svg')
    ? // prettier-ignore
      html`<img alt="" width="200" height="100" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(value)}">`
    : escape(value);

/**
 * The value of a column, for a tooltip. Give the tooltip as rows, never as one
 * string: Bokeh shows a string, with the values in it, as HTML. And without the
 * braces here, a column named
 * "x{safe}" would make Bokeh show the values of x as HTML.
 */
export const tooltipField = (column) =>
  `@{${`${column}`.replace(/[{}]/g, '')}}`;

/** Fixed text for a tooltip, so without references to a column. */
export const tooltipText = (text) => `${text}`.replace(/@/g, '');
