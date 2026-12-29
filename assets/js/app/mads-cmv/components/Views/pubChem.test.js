import { describe, expect, test, vi } from 'vitest';
import lookUpMolecule, { canLookUp } from './pubChem';

const atoms = [
  '  1  0  0  0  0  0  0  0  0  0999 V2000',
  '    0.0000    0.0000    0.0000 O   0  0  0  0  0  0  0  0  0  0  0  0',
  'M  END',
];
const MOL = ['Secret project', '  Somebody', 'A comment', ...atoms];

const answer = (body, status = 200) =>
  vi.fn(() =>
    Promise.resolve({
      ok: status < 400,
      status,
      json: () => Promise.resolve(body),
    })
  );
const found = (properties) => ({
  PropertyTable: { Properties: [properties] },
});
const WATER = { CID: 962, Title: 'Water', SMILES: 'O' };

describe('canLookUp', () => {
  test.each([
    ['mol', true],
    ['sdf', false],
    ['xyz', false],
    ['cif', false],
  ])('%s: %s', (format, expected) => {
    expect(canLookUp(MOL.join('\n'), format)).toBe(expected);
  });

  test('not without a molecule', () => {
    expect(canLookUp(undefined, undefined)).toBe(false);
    expect(canLookUp('hello', 'mol')).toBe(false);
  });
});

describe('what is sent', () => {
  const sent = async (lines) => {
    const fetch = answer(found(WATER));
    await lookUpMolecule(lines.join('\n'), fetch);
    return fetch.mock.calls[0][1].body.get('sdf');
  };
  const molecule = (lines) => ['', '', '', ...lines, '$$$$', ''].join('\n');
  const HEADER = ['Secret V2000', '  Secret V3000', 'Secret V2000'];
  const COUNTS = '  2  1  0  0  1  0  0  0  0  0999 V2000';
  const ATOMS = [
    '    0.0000    0.0000    0.0000 N   0  3  0  0  0  0  0  0  0  0  0  0',
    '  -10.0000  -10.0000    0.0000 C   0  0  0  0  0  0  0  0  0  0  0  0',
  ];
  const BOND = '  1  2  1  0  0  0  0';
  const CHARGE = 'M  CHG  1   1   1';

  test('no text from the header or the properties', async () => {
    const text = await sent([
      ...HEADER,
      COUNTS,
      ...ATOMS,
      BOND,
      'A    1',
      'Secret alias',
      'V    1 Secret value',
      CHARGE,
      'M  ISO  1   2  13',
      'M  STY  1   1 DAT',
      'M  SED   1 Secret batch',
      'M  CHG Secret',
      'M  END',
    ]);
    expect(text).toBe(
      molecule([COUNTS, ...ATOMS, BOND, CHARGE, 'M  ISO  1   2  13', 'M  END'])
    );
  });

  test('no label that looks like a property', async () => {
    const text = await sent([
      ...HEADER,
      COUNTS,
      ...ATOMS,
      BOND,
      'A    1',
      CHARGE,
      'G    1  2',
      'M  RAD  1   1   2',
      'M  END',
    ]);
    expect(text).toBe(molecule([COUNTS, ...ATOMS, BOND, 'M  END']));
  });

  test('the symbols of elements in the usual case', async () => {
    const atoms = [
      ATOMS[0].replace(' N  ', ' CL '),
      ATOMS[1].replace(' C  ', ' D  '),
    ];
    const text = await sent([...HEADER, COUNTS, ...atoms, BOND, 'M  END']);
    expect(text).toBe(
      molecule([COUNTS, atoms[0].replace('CL', 'Cl'), atoms[1], BOND, 'M  END'])
    );
  });

  test('no text after the numbers of a line', async () => {
    const text = await sent([
      ...HEADER,
      '  2  1  0  0  1  Secret      0999 V2000',
      `${ATOMS[0]} Secret`,
      ATOMS[1],
      `${BOND} Secret`,
      'M  END',
    ]);
    expect(text).toBe(molecule([COUNTS, ...ATOMS, BOND, 'M  END']));
  });

  test('no text from a V3000 file', async () => {
    const text = await sent([
      ...HEADER,
      '  0  0  0     0  0            999 V3000',
      'M  V30 BEGIN CTAB',
      'M  V30 COUNTS 2 1 1 0 0 REGNO=1234',
      'M  V30 BEGIN ATOM',
      'M  V30 1 N 0 0 0 0 CHG=1 CLASS=Secret',
      'M  V30 2 C -1.5 0.25 0 0 -',
      'M  V30 MASS=13',
      'M  V30 END ATOM',
      'M  V30 BEGIN BOND',
      'M  V30 1 1 1 2 CFG=1 DISP=Secret',
      'M  V30 END BOND',
      'M  V30 BEGIN SGROUP',
      'M  V30 1 DAT 0 ATOMS=(1 1) FIELDDATA="Secret"',
      'M  V30 END SGROUP',
      'M  V30 END CTAB',
      'M  END',
    ]);
    expect(text).toBe(
      molecule([
        '  0  0  0  0  0  0  0  0  0  0999 V3000',
        'M  V30 BEGIN CTAB',
        'M  V30 COUNTS 2 1 0 0 0',
        'M  V30 BEGIN ATOM',
        'M  V30 1 N 0 0 0 0 CHG=1',
        'M  V30 2 C -1.5 0.25 0 0 MASS=13',
        'M  V30 END ATOM',
        'M  V30 BEGIN BOND',
        'M  V30 1 1 1 2 CFG=1',
        'M  V30 END BOND',
        'M  V30 END CTAB',
        'M  END',
      ])
    );
  });

  test.each([
    ['no end', [...HEADER, COUNTS, ...ATOMS, BOND]],
    [
      'the end is in the next molecule',
      [
        ...HEADER,
        COUNTS,
        ...ATOMS,
        BOND,
        '> <OWNER>',
        'Secret',
        '',
        '$$$$',
        ...MOL,
      ],
    ],
    ['too few atoms', [...HEADER, COUNTS, ATOMS[0], BOND, 'M  END']],
    ...['ABC', 'X42', 'R# ', '*  '].map((symbol) => [
      `${symbol} is not an element`,
      [
        ...HEADER,
        COUNTS,
        ATOMS[0].replace('N  ', symbol),
        ATOMS[1],
        BOND,
        'M  END',
      ],
    ]),
    [
      'not an element in V3000',
      [
        ...HEADER,
        '  0  0  0     0  0            999 V3000',
        'M  V30 COUNTS 1 0 0 0 0',
        'M  V30 BEGIN ATOM',
        'M  V30 1 ABC 0 0 0 0',
        'M  V30 END ATOM',
        'M  END',
      ],
    ],
    [
      'text for an atom',
      [...HEADER, COUNTS, 'Secret', ATOMS[1], BOND, 'M  END'],
    ],
    [
      'a line is missing in the header',
      [...HEADER.slice(1), COUNTS, ...ATOMS, BOND, 'M  END'],
    ],
    [
      'V3000 without atoms',
      [...HEADER, '  0  0  0     0  0            999 V3000', 'M  END'],
    ],
  ])('nothing if the file is not as expected: %s', async (_, lines) => {
    expect(canLookUp(lines.join('\n'), 'mol')).toBe(false);
    const fetch = answer(found(WATER));
    await expect(lookUpMolecule(lines.join('\n'), fetch)).rejects.toThrow();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe('lookUpMolecule', () => {
  test('returns the compound', async () => {
    const fetch = answer(found(WATER));
    expect(await lookUpMolecule(MOL.join('\n'), fetch)).toEqual({
      cid: 962,
      name: 'Water',
      smiles: 'O',
    });
  });

  test.each([
    ['\n', ''],
    ['\r\n', ''],
    ['\n', '\n> <OWNER>\nSomebody\n\n$$$$\nNext molecule\n'],
  ])('sends the atoms and bonds only', async (newline, rest) => {
    const fetch = answer(found(WATER));
    await lookUpMolecule(MOL.join(newline) + rest, fetch);
    const [url, { method, body }] = fetch.mock.calls[0];
    expect(url).toMatch(/^https:\/\/pubchem\.ncbi\.nlm\.nih\.gov\//);
    expect(method).toBe('POST');
    expect([...body.keys()]).toEqual(['sdf']);
    expect(body.get('sdf')).toBe(['', '', '', ...atoms, '$$$$', ''].join('\n'));
  });

  test('leaves the name empty if the compound has none', async () => {
    const fetch = answer(found({ CID: 5, SMILES: 'C' }));
    expect(await lookUpMolecule(MOL.join('\n'), fetch)).toEqual({
      cid: 5,
      name: '',
      smiles: 'C',
    });
  });

  test.each([
    ['no compound', answer(found({ CID: 0 }))],
    ['no table', answer({})],
    ['404', answer({}, 404)],
  ])('returns nothing for an unknown molecule: %s', async (_, fetch) => {
    expect(await lookUpMolecule(MOL.join('\n'), fetch)).toBeUndefined();
  });

  test.each([400, 503])('fails on status %s', async (status) => {
    await expect(
      lookUpMolecule(MOL.join('\n'), answer({}, status))
    ).rejects.toMatchObject({ status });
  });

  test('gives up after a while', async () => {
    const fetch = answer(found(WATER));
    await lookUpMolecule(MOL.join('\n'), fetch);
    expect(fetch.mock.calls[0][1].signal).toBeInstanceOf(AbortSignal);
  });
});
