import { test, expect } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

const PUBCHEM = 'https://pubchem.ncbi.nlm.nih.gov/rest/**';
const MOL = `Secret project
  Somebody

  3  2  0  0  0  0  0  0  0  0999 V2000
    0.0000    0.0000    0.0000 O   0  0  0  0  0  0  0  0  0  0  0  0
    0.9572    0.0000    0.0000 H   0  0  0  0  0  0  0  0  0  0  0  0
   -0.2400    0.9266    0.0000 H   0  0  0  0  0  0  0  0  0  0  0  0
  1  2  1  0
  1  3  1  0
A    1
Secret alias
M  END
> <CSID>
937

$$$$
`;
const WATER = {
  PropertyTable: { Properties: [{ CID: 962, SMILES: 'O', Title: 'Water' }] },
};

const openForm = async (page) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  const view = await workspace.addView('Molecule3D');
  await workspace.openSettings(view);
  const { dialog } = workspace;
  return {
    workspace,
    view,
    dialog,
    button: dialog.getByRole('button', { name: 'Look up on PubChem' }),
    name: dialog.locator('[name="molName"]'),
    load: (name, text) =>
      page.locator('#file').setInputFiles({
        name,
        mimeType: 'text/plain',
        buffer: Buffer.from(text),
      }),
  };
};

test('the name of a molecule is looked up on PubChem on request only', async ({
  userPage: page,
  baseURL,
}) => {
  const elsewhere = [];
  page.on('request', (request) => {
    const { origin, hostname } = new URL(request.url());
    if (origin !== new URL(baseURL).origin && !/^(fonts\.|$)/.test(hostname))
      elsewhere.push(request);
  });
  await page.route(PUBCHEM, (route) => route.fulfill({ json: WATER }));

  const { workspace, view, dialog, button, name, load } = await openForm(page);
  await expect(button).toBeDisabled();
  await load('water.mol', MOL);
  await expect(button).toBeEnabled();
  await expect(dialog).toContainText('sends the atoms and bonds');
  await expect(dialog.locator('[name="molUrl"]')).toHaveValue(
    /chemspider\.com\/Chemical-Structure\.937\.html$/
  );
  await page.waitForTimeout(500);
  expect(
    elsewhere.map((r) => r.url()),
    'requests before the button'
  ).toEqual([]);

  await button.click();
  await expect(name).toHaveValue('Water');
  await expect(
    dialog.getByRole('link', { name: 'PubChem CID 962' })
  ).toHaveAttribute('href', 'https://pubchem.ncbi.nlm.nih.gov/compound/962');
  expect(elsewhere).toHaveLength(1);
  expect(decodeURIComponent(elsewhere[0].postData())).not.toMatch(
    /Secret|Somebody|CSID/
  );

  await workspace.submitSettings();
  await expect(view).toContainText('Water');
  await expect(
    view.locator('a[href*="scan.sci.hokudai.ac.jp"]')
  ).toHaveAttribute('href', /q=O&/);

  // The molecule is still there when the settings are opened again.
  await workspace.openSettings(view);
  await expect(button).toBeEnabled();
});

test('a lookup without a result keeps the name', async ({ userPage: page }) => {
  await page.route(PUBCHEM, (route) =>
    route.fulfill({ json: { PropertyTable: { Properties: [{ CID: 0 }] } } })
  );
  const { dialog, button, name, load } = await openForm(page);
  await load('water.mol', MOL);
  await name.fill('My molecule');
  await button.click();
  await expect(dialog).toContainText('PubChem does not know this molecule.');
  await expect(name).toHaveValue('My molecule');

  await load('iron.xyz', '1\n\nFe 0 0 0\n');
  await expect(dialog).not.toContainText(
    'PubChem does not know this molecule.'
  );
  await expect(button).toBeDisabled();
});

for (const [status, message] of [
  [400, 'PubChem could not read this structure.'],
  [503, 'PubChem did not answer. Please try again later.'],
]) {
  test(`a failed lookup is explained: ${status}`, async ({
    userPage: page,
  }) => {
    await page.route(PUBCHEM, (route) => route.fulfill({ status, json: {} }));
    const { dialog, button, load } = await openForm(page);
    await load('water.mol', MOL);
    await button.click();
    await expect(dialog).toContainText(message);
    await expect(button).toBeEnabled();
  });
}

test('a molecule without a name on PubChem keeps the name', async ({
  userPage: page,
}) => {
  await page.route(PUBCHEM, (route) =>
    route.fulfill({
      json: { PropertyTable: { Properties: [{ CID: 5, SMILES: 'O' }] } },
    })
  );
  const { dialog, button, name, load } = await openForm(page);
  await load('water.mol', MOL);
  await name.fill('My molecule');
  await button.click();
  await expect(dialog).toContainText('PubChem CID 5. It has no name there.');
  await expect(name).toHaveValue('My molecule');
});

test('the page on PubChem is kept as the source of the name', async ({
  userPage: page,
}) => {
  await page.route(PUBCHEM, (route) => route.fulfill({ json: WATER }));
  const { dialog, button, name, load } = await openForm(page);
  const url = dialog.locator('[name="molUrl"]');
  await load('water.mol', MOL.replace(/> <CSID>[^$]*/, ''));
  await expect(url).toHaveValue('');
  await button.click();
  await expect(name).toHaveValue('Water');
  await expect(url).toHaveValue(
    'https://pubchem.ncbi.nlm.nih.gov/compound/962'
  );

  // A link that is already there stays.
  await load('water.mol', MOL);
  await expect(url).toHaveValue(/chemspider/);
  await button.click();
  await expect(name).toHaveValue('Water');
  await expect(url).toHaveValue(/chemspider/);
});

test('an answer for the previous file is not used', async ({
  userPage: page,
}) => {
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  await page.route(PUBCHEM, async (route) => {
    await held;
    await route.fulfill({ json: WATER });
  });
  const { button, name, load } = await openForm(page);
  await load('water.mol', MOL);
  await button.click();
  await load('other.mol', MOL.replace('Secret project', 'Other'));
  await expect(button).toBeEnabled();
  const answered = page.waitForResponse(PUBCHEM);
  release();
  await answered;
  await page.waitForTimeout(300);
  await expect(name).toHaveValue('');
});

test('nothing is looked up while a file is read', async ({
  userPage: page,
}) => {
  let requests = 0;
  await page.route(PUBCHEM, (route) => {
    requests += 1;
    return route.fulfill({ json: WATER });
  });
  const { button, name, load, dialog } = await openForm(page);
  const text = dialog.locator('[name="molStr"]');
  await load('water.mol', MOL);
  await expect(button).toBeEnabled();

  // Hold the next files back, like large ones.
  await page.evaluate(() => {
    const read = FileReader.prototype.readAsBinaryString;
    window.held = [];
    FileReader.prototype.readAsBinaryString = function hold(file) {
      window.held.push(() => read.call(this, file));
    };
  });
  await load('first.mol', MOL.replace('Secret project', 'First'));
  await expect(button).toBeDisabled();
  await load('second.mol', MOL.replace('Secret project', 'Second'));
  await page.evaluate(() => window.held[1]());
  await expect(text).toHaveValue(/^Second/);
  await expect(button).toBeEnabled();

  // The first file comes last, but it is not the chosen one any more.
  await page.evaluate(() => window.held[0]());
  await page.waitForTimeout(300);
  await expect(text).toHaveValue(/^Second/);
  await expect(name).toHaveValue('');
  expect(requests).toBe(0);
});
