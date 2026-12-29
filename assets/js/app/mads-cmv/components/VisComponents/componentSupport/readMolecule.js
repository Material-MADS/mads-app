// Reads the text of a MOL, XYZ or CIF file for the Molecule3D view, with the
// parsers of 3Dmol.js. For CIF it fills the unit cell itself: 3Dmol.js 3.0
// knows only the old name of the symmetry operations, and draws an atom on a
// symmetry element once for every operation that leaves it in place.

const PARSERS = { mol: 'sdf', xyz: 'xyz', cif: 'cif' };

// Atoms closer than this (in angstroms) are the same one.
const SAME_PLACE = 0.1;

// Two atoms are bonded when they are at most this much further apart than the
// sum of their covalent radii; the margin (0.25) is set in 3Dmol.js. These
// radii are from Cordero et al., Dalton Trans. 2008, 2832. The ones 3Dmol.js
// brings are too small for ionic crystals (no bonds in NaCl) and lack
// chromium, arsenic and the lanthanides.
// prettier-ignore
const COVALENT_RADII = {
  H: 0.31, He: 0.28, Li: 1.28, Be: 0.96, B: 0.84, C: 0.76, N: 0.71, O: 0.66, F: 0.57, Ne: 0.58,
  Na: 1.66, Mg: 1.41, Al: 1.21, Si: 1.11, P: 1.07, S: 1.05, Cl: 1.02, Ar: 1.06, K: 2.03, Ca: 1.76,
  Sc: 1.7, Ti: 1.6, V: 1.53, Cr: 1.39, Mn: 1.39, Fe: 1.32, Co: 1.26, Ni: 1.24, Cu: 1.32, Zn: 1.22,
  Ga: 1.22, Ge: 1.2, As: 1.19, Se: 1.2, Br: 1.2, Kr: 1.16, Rb: 2.2, Sr: 1.95, Y: 1.9, Zr: 1.75,
  Nb: 1.64, Mo: 1.54, Tc: 1.47, Ru: 1.46, Rh: 1.42, Pd: 1.39, Ag: 1.45, Cd: 1.44, In: 1.42, Sn: 1.39,
  Sb: 1.39, Te: 1.38, I: 1.39, Xe: 1.4, Cs: 2.44, Ba: 2.15, La: 2.07, Ce: 2.04, Pr: 2.03, Nd: 2.01,
  Pm: 1.99, Sm: 1.98, Eu: 1.98, Gd: 1.96, Tb: 1.94, Dy: 1.92, Ho: 1.92, Er: 1.89, Tm: 1.9, Yb: 1.87,
  Lu: 1.87, Hf: 1.75, Ta: 1.7, W: 1.62, Re: 1.51, Os: 1.44, Ir: 1.41, Pt: 1.36, Au: 1.36, Hg: 1.32,
  Tl: 1.45, Pb: 1.46, Bi: 1.48, Po: 1.4, At: 1.5, Rn: 1.5, Fr: 2.6, Ra: 2.21, Ac: 2.15, Th: 2.06,
  Pa: 2, U: 1.96, Np: 1.9, Pu: 1.87, Am: 1.8, Cm: 1.69,
};

const isPlaced = ({ x, y, z }) => [x, y, z].every(Number.isFinite);

/** One part of a symmetry operation, such as "1/2-x", as a function of a position. */
const parseTerms = (text) => {
  const terms = text.toLowerCase().match(/[+-]?[^+-]+/g) || [];
  const parsed = terms.map((term) => {
    const [, sign, number, divisor, axis] =
      term.match(/^([+-]?)(\d*\.?\d*)(?:\/(\d+))?\*?([xyz]?)$/) || [];
    if (!number && !axis) throw new Error(`Unknown symmetry: ${text}`);
    const size = (number ? Number(number) : 1) / Number(divisor || 1);
    return [sign === '-' ? -size : size, 'xyz'.indexOf(axis || ' ')];
  });
  return (position) =>
    parsed.reduce(
      (sum, [factor, axis]) => sum + factor * (axis < 0 ? 1 : position[axis]),
      0
    );
};

const CIF_VALUES = /'[^']*'(?=\s|$)|"[^"]*"(?=\s|$)|\S+/g;

/** Where a name stands in a CIF file: its column, and the rows of its loop. */
const findColumn = (lines, pattern) => {
  const isName = (line = '') => line.trim().startsWith('_');
  const line = lines.findIndex((text) => pattern.test(text.trim()));
  if (line < 0) return undefined;
  let first = line;
  while (isName(lines[first - 1])) first -= 1;
  let start = line + 1;
  while (isName(lines[start])) start += 1;
  let end = start;
  while (end < lines.length && !/^\s*(_|loop_|data_|#)/i.test(lines[end]))
    end += 1;
  return { line, column: line - first, start, end };
};

/** The symmetry operations in a CIF file, as functions of a fractional position. */
const symmetryOperations = (lines) => {
  const found = findColumn(
    lines,
    /^_(space_group_symop[._]operation|symmetry_equiv[._]pos_as)_xyz\b/i
  );
  if (!found) return [];
  // The only operation may stand next to the name, without a loop.
  const texts = [lines[found.line].trim().replace(/^\S+/, '')].concat(
    lines
      .slice(found.start, found.end)
      .map((line) => (line.match(CIF_VALUES) || [])[found.column])
  );
  return texts
    .map((text) => (text || '').replace(/['"\s]/g, '').split(','))
    .filter((parts) => parts.length === 3)
    .map((parts) => {
      const terms = parts.map(parseTerms);
      return (position) => terms.map((term) => term(position));
    });
};

/** Drop the atoms with an unknown position; 3Dmol.js puts them at the origin. */
const withoutUnplacedAtoms = (lines) => {
  const found = findColumn(lines, /^_atom_site[._]fract_x\b/i);
  if (!found) return lines;
  return lines.filter((line, i) => {
    if (i < found.start || i >= found.end) return true;
    return !['?', '.'].includes((line.match(CIF_VALUES) || [])[found.column]);
  });
};

/** Conversions between fractional and Cartesian positions; a lies along x, b in the xy plane. */
const cellAxes = ({ a, b, c, alpha, beta, gamma }) => {
  const [cosA, cosB, cosC] = [alpha, beta, gamma].map((angle) =>
    Math.cos((angle * Math.PI) / 180)
  );
  const sinC = Math.sin((gamma * Math.PI) / 180);
  const cy = (c * (cosA - cosB * cosC)) / sinC;
  const cz = Math.sqrt(c * c * (1 - cosB * cosB) - cy * cy);
  return {
    toCartesian: ([u, v, w]) => [
      a * u + b * cosC * v + c * cosB * w,
      b * sinC * v + cy * w,
      cz * w,
    ],
    toFractional: ({ x, y, z }) => {
      const w = z / cz;
      const v = (y - cy * w) / (b * sinC);
      return [(x - b * cosC * v - c * cosB * w) / a, v, w];
    },
  };
};

const fillUnitCell = (atoms, cell, operations) => {
  const { toCartesian, toFractional } = cellAxes(cell);
  return atoms.flatMap((atom) => {
    const position = toFractional(atom);
    const places = [];
    operations.forEach((operation) => {
      const place = operation(position).map((v) => v - Math.floor(v));
      const isKnown = places.some((other) => {
        // The nearest copy of the other atom may be in the next cell.
        const apart = place.map((v, i) => v - other[i]);
        const nearest = apart.map((v) => v - Math.round(v));
        return Math.hypot(...toCartesian(nearest)) < SAME_PLACE;
      });
      if (!isKnown) places.push(place);
    });
    return places.map((place) => {
      // Not at the far side of the cell because of a rounding error.
      const inside = place.map((v) => (v > 1 - 1e-6 ? 0 : v));
      const [x, y, z] = toCartesian(inside);
      return { ...atom, x, y, z };
    });
  });
};

/**
 * Read a molecule.
 *
 * @param {object} $3Dmol the 3Dmol.js module
 * @param {string} text the content of the file
 * @param {string} format 'mol', 'xyz' or 'cif'
 * @returns {{atoms: object[], bondCount: number}} the atoms as 3Dmol.js wants
 *   them: element, position, and the indices of the bonded atoms
 * @throws if the text is not a molecule in this format
 */
export default function readMolecule($3Dmol, text, format) {
  if (!Object.keys(PARSERS).includes(format)) {
    throw new Error(`Unknown format: ${format}`);
  }
  Object.entries(COVALENT_RADII).forEach(([element, radius]) =>
    $3Dmol.setBondLength(element, radius)
  );

  const isCrystal = format === 'cif';
  let lines = String(text).split(/\r?\n|\r/);
  if (isCrystal) lines = withoutUnplacedAtoms(lines);
  const frames = $3Dmol.Parsers[PARSERS[format]](lines.join('\n'), {
    assignBonds: !isCrystal,
  });
  const frame = frames.findIndex((list) => list.some(isPlaced));
  if (frame < 0) throw new Error('No atoms found');

  let atoms = frames[frame];
  if (isCrystal) {
    const { cryst } = frames.modelData[frame];
    const operations = symmetryOperations(lines);
    if (cryst && operations.length) {
      atoms = fillUnitCell(atoms, cryst, operations);
    }
    // The XYZ parser finds the bonds between atoms at any position.
    const rows = atoms.map(({ elem, x, y, z }) => `${elem} ${x} ${y} ${z}`);
    [atoms] = $3Dmol.Parsers.xyz([rows.length, '', ...rows].join('\n'), {});
  }

  const ends = atoms.reduce((sum, { bonds }) => sum + bonds.length, 0);
  return { atoms, bondCount: ends / 2 };
}
