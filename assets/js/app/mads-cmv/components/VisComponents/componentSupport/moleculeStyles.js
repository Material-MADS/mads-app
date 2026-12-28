// The drawing styles of the Molecule3D view, as styles of 3Dmol.js. The sizes
// are in angstroms.

export const DRAW_TYPES = [
  'Ball and Stick',
  'Stick',
  'van der Waals Spheres',
  'Wireframe',
  'Line',
];

const HIGHLIGHTS = {
  selected: { color: '#39ff14', scale: 0.6 },
  locked: { color: '#ffa500', scale: 0.7 },
};

/**
 * The style of an atom and its half of the bonds.
 *
 * @param {string} type one of DRAW_TYPES
 * @param {object} [options]
 * @param {string} [options.color] instead of the color of the element
 * @param {{color: string, size: number}} [options.bonds] color and diameter
 * @param {'selected'|'locked'} [options.highlight]
 */
export function atomStyle(type, { color, bonds = {}, highlight } = {}) {
  const paint = color ? { color } : { colorscheme: 'Jmol' };
  const radius = (diameter) => (bonds.size > 0 ? bonds.size : diameter) / 2;
  const styles = {
    'Ball and Stick': {
      sphere: { scale: 0.3, ...paint },
      stick: { radius: radius(0.3), color: bonds.color || '#777777' },
    },
    Stick: {
      sphere: { radius: radius(0.8), ...paint },
      stick: { radius: radius(0.8), singleBonds: true, ...paint },
    },
    'van der Waals Spheres': { sphere: { scale: 1, ...paint } },
    Wireframe: {
      sphere: { radius: 0.075, ...paint },
      // The lines of a double or triple bond are only seen as separate if they
      // are scaled up; 3Dmol.js takes the distance from their radius.
      stick: {
        radius: radius(0.05),
        doubleBondScaling: 1.8,
        tripleBondScaling: 1,
        ...paint,
      },
    },
    Line: { line: { ...paint } },
  };
  const style = styles[type] || styles[DRAW_TYPES[0]];
  if (!highlight) return style;
  const mark = HIGHLIGHTS[highlight];
  const isFullSize = style === styles['van der Waals Spheres'];
  return { ...style, sphere: { ...mark, scale: isFullSize ? 1 : mark.scale } };
}
