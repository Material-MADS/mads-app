import lookUpMolecule, { canLookUp } from './pubChem';

const atoms = [
  '  1  0  0  0  0  0  0  0  0  0999 V2000',
  '    0.0000    0.0000    0.0000 O   0  0  0  0  0  0  0  0  0  0  0  0',
  'M  END',
];
const MOL = ['Secret project', '  Somebody', 'A comment', ...atoms];

const answer = (body, status = 200) =>
  jest.fn(() =>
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
    ).rejects.toThrow(`${status}`);
  });
});
