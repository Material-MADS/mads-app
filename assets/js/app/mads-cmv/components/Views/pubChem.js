// Looks up a molecule on PubChem by its structure.
// See https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest

const SITE = 'https://pubchem.ncbi.nlm.nih.gov';

export const compoundUrl = (cid) => `${SITE}/compound/${cid}`;

/**
 * The atoms and bonds of the first molecule in a MOL file. The name,
 * the comments and the data fields may be private, so they are left out.
 */
const structureOf = (text) => {
  const lines = `${text || ''}`.split(/\r\n|\r|\n/);
  const start = lines.findIndex((line) => /V[23]000\s*$/.test(line));
  if (start < 0) return undefined;
  const length = lines.slice(start).findIndex((line) => /^M {2}END/.test(line));
  if (length < 0) return undefined;
  const structure = lines.slice(start, start + length + 1);
  return ['', '', '', ...structure, '$$$$', ''].join('\n');
};

/** Only MOL files have bonds, which PubChem needs to find a molecule. */
export const canLookUp = (text, format) =>
  format === 'mol' && structureOf(text) !== undefined;

/**
 * Send the structure to PubChem.
 *
 * @returns {Promise<{cid: number, name: string, smiles: string}|undefined>}
 *   undefined if PubChem does not know the molecule
 */
export default async function lookUpMolecule(text, fetch = window.fetch) {
  const response = await fetch(
    `${SITE}/rest/pug/compound/sdf/property/Title,SMILES/JSON`,
    { method: 'POST', body: new URLSearchParams({ sdf: structureOf(text) }) }
  );
  if (response.status === 404) return undefined;
  if (!response.ok) throw new Error(`PubChem answered ${response.status}`);
  const { PropertyTable: { Properties: [compound] = [] } = {} } =
    await response.json();
  if (!compound || !compound.CID) return undefined;
  const { CID: cid, Title: name = '', SMILES: smiles = '' } = compound;
  return { cid, name, smiles };
}
