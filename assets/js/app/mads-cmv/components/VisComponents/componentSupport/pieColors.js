import * as palettes from '@bokeh/bokehjs/build/js/lib/api/palettes';

export const DEFAULT_COLOR_MAP = 'Category20c';

// Bokeh has its palettes by size, from 3 colors on.
const SMALLEST = 3;
const LARGEST_SMALL = 20;

const paletteOfSize = (colorMap, size) =>
  palettes[`${colorMap}${size}`] || palettes[`${colorMap}_${size}`];

/**
 * One color for each slice, from the given color map or, if it has no palette
 * of that size, from a default one. Returns the name of the map it used.
 */
export default function pieColors(count, colorMap = DEFAULT_COLOR_MAP) {
  if (count <= LARGEST_SMALL) {
    const size = Math.max(count, SMALLEST);
    const chosen = paletteOfSize(colorMap, size);
    return {
      colorMap: chosen ? colorMap : DEFAULT_COLOR_MAP,
      colors: (chosen || paletteOfSize(DEFAULT_COLOR_MAP, size)).slice(
        0,
        count
      ),
    };
  }
  const chosen = palettes[`${colorMap}256`];
  const palette = chosen || palettes.Magma256;
  const step = Math.max(1, Math.floor(palette.length / count));
  return {
    colorMap: chosen ? colorMap : 'Magma',
    colors: Array.from({ length: count }, (_, i) => palette[i * step]),
  };
}
