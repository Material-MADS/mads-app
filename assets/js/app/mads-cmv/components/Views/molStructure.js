// Rebuilds the first molecule of a MOL file from its atoms and bonds only.
// The header, the labels, the data and anything else that may be private is
// left out: a line is kept only as far as it has the expected numbers.
// A file that is not as expected gives undefined.

const ATOM =
  /^(?:\s*-?\d*\.\d+){3}\s+[A-Za-z*#][A-Za-z0-9#]{0,2}(?=\s|$)(?:\s+-?\d+)*/;
const BOND = /^(?:[ \d]{3}){3,7}/;
const PROPERTY = /^M {2}(?:CHG|ISO|RAD)(?:\s+-?\d+)+\s*$/;

const V30_ATOM = /^\d+ [A-Za-z*#][A-Za-z0-9#]{0,2}(?: -?\d*\.?\d+){3} \d+/;
const V30_ATOM_OPTION = /^(?:CHG|RAD|CFG|MASS|VAL)=-?\d+$/;
const V30_BOND = /^\d+ \d+ \d+ \d+/;
const V30_BOND_OPTION = /^CFG=\d$/;

const isMissing = (value) => value === undefined;

const matchAll = (lines, pattern) => {
  const found = lines.map((line) => pattern.exec(line)?.[0].trimEnd());
  return found.some(isMissing) ? undefined : found;
};

const readV2000 = (lines) => {
  const counts = /^([ \d]{3})([ \d]{3})/.exec(lines[0]);
  if (!counts) return undefined;
  const [numAtoms, numBonds] = [Number(counts[1]), Number(counts[2])];
  const end = 1 + numAtoms + numBonds;
  if (!numAtoms || lines.length < end) return undefined;
  const atoms = matchAll(lines.slice(1, 1 + numAtoms), ATOM);
  const bonds = matchAll(lines.slice(1 + numAtoms, end), BOND);
  if (!atoms || !bonds) return undefined;
  const chiral = lines[0].slice(12, 15) === '  1' ? '  1' : '  0';
  return [
    `${counts[0]}  0  0${chiral}  0  0  0  0  0999 V2000`,
    ...atoms,
    ...bonds,
    ...lines.slice(end).filter((line) => PROPERTY.test(line)),
  ];
};

const readV3000 = (lines) => {
  // A line that ends with a hyphen goes on in the next one.
  const entries = lines
    .slice(1)
    .map((line) => line.replace(/^M {2}V30 /, '').trimEnd())
    .join('\n')
    .replace(/-\n/g, '')
    .split('\n')
    .map((entry) => entry.trim().replace(/\s+/g, ' '));

  const readBlock = (name, pattern, option) => {
    const start = entries.indexOf(`BEGIN ${name}`);
    const end = entries.indexOf(`END ${name}`);
    if (start < 0 || end < start) return [];
    const block = entries.slice(start + 1, end);
    const found = matchAll(block, pattern);
    return found?.map((text, i) => {
      const options = block[i].slice(text.length).split(' ');
      return [text, ...options.filter((o) => option.test(o))].join(' ');
    });
  };

  const counts = entries
    .map((entry) => /^COUNTS (\d+) (\d+) \d+ \d+ ([01])\b/.exec(entry))
    .find(Boolean);
  const atoms = readBlock('ATOM', V30_ATOM, V30_ATOM_OPTION);
  const bonds = readBlock('BOND', V30_BOND, V30_BOND_OPTION);
  if (!counts || !atoms?.length || !bonds) return undefined;
  if (atoms.length !== Number(counts[1])) return undefined;
  if (bonds.length !== Number(counts[2])) return undefined;
  return [
    '  0  0  0  0  0  0  0  0  0  0999 V3000',
    ...[
      'BEGIN CTAB',
      `COUNTS ${atoms.length} ${bonds.length} 0 0 ${counts[3]}`,
      'BEGIN ATOM',
      ...atoms,
      'END ATOM',
      ...(bonds.length ? ['BEGIN BOND', ...bonds, 'END BOND'] : []),
      'END CTAB',
    ].map((entry) => `M  V30 ${entry}`),
  ];
};

export default function molStructure(text) {
  const lines = `${text || ''}`.split(/\r\n|\r|\n/).slice(3);
  const end = lines.findIndex((line) => /^(?:M {2}END|\$\$\$\$|> )/.test(line));
  if (end < 1 || !lines[end].startsWith('M')) return undefined;
  const [, version] = /(V[23]000)\s*$/.exec(lines[0]) || [];
  if (!version) return undefined;
  const read = version === 'V2000' ? readV2000 : readV3000;
  const structure = read(lines.slice(0, end));
  return structure && ['', '', '', ...structure, 'M  END', '$$$$', ''].join('\n');
}
