// Looks up a molecule on PubChem by its structure.
// See https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest

import molStructure from './molStructure';

const SITE = 'https://pubchem.ncbi.nlm.nih.gov';

export const compoundUrl = (cid) => `${SITE}/compound/${cid}`;

// PubChem itself stops after 30 seconds.
const TIMEOUT_MS = 40000;

const timeoutSignal = (ms) => {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
};

/** Only MOL files have bonds, which PubChem needs to find a molecule. */
export const canLookUp = (text, format) =>
  format === 'mol' && molStructure(text) !== undefined;

/**
 * Send the atoms and bonds of the molecule to PubChem. The name, the labels
 * and the data in the file may be private, so they are not sent.
 *
 * @returns {Promise<{cid: number, name: string, smiles: string}|undefined>}
 *   undefined if PubChem does not know the molecule
 */
export default async function lookUpMolecule(text, fetch = window.fetch) {
  const sdf = molStructure(text);
  if (!sdf) throw new Error('No structure to look up');
  const response = await fetch(
    `${SITE}/rest/pug/compound/sdf/property/Title,SMILES/JSON`,
    {
      method: 'POST',
      body: new URLSearchParams({ sdf }),
      signal: timeoutSignal(TIMEOUT_MS),
    }
  );
  if (response.status === 404) return undefined;
  if (!response.ok) {
    const error = new Error(`PubChem answered ${response.status}`);
    error.status = response.status;
    throw error;
  }
  const { PropertyTable: { Properties: [compound] = [] } = {} } =
    await response.json();
  if (!compound || !compound.CID) return undefined;
  const { CID: cid, Title: name = '', SMILES: smiles = '' } = compound;
  return { cid, name, smiles };
}
