import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

const atom = (x, y, z, element) =>
  `${[x, y, z].map((v) => v.toFixed(4).padStart(10)).join('')} ${element.padEnd(
    3
  )} 0  0  0  0  0  0  0  0  0  0  0  0`;

const WATER = [
  'water',
  '',
  '',
  '  3  2  0  0  0  0            999 V2000',
  atom(0, 0, 0, 'O'),
  atom(0.96, 0, 0, 'H'),
  atom(-0.24, 0.93, 0, 'H'),
  '  1  2  1  0  0  0  0',
  '  1  3  1  0  0  0  0',
  'M  END',
  '> <FORMULA>',
  'H2O',
  '',
  '> <SOURCE>',
  'written by hand',
  '',
  '$$$$',
  '',
].join('\n');

const METHANOL_XYZ = `6
methanol
C -0.047 0.664 0.000
O -0.047 -0.758 0.000
H -1.093 0.970 0.000
H 0.878 -1.046 0.000
H 0.438 1.071 0.889
H 0.438 1.071 -0.889
`;

// One atom of iron, and the symmetry that puts another one in the middle of
// the cell. The inversion gives atoms that are there already.
const IRON_CIF = `data_iron
_cell_length_a 2.8665
_cell_length_b 2.8665
_cell_length_c 2.8665
_cell_angle_alpha 90
_cell_angle_beta 90
_cell_angle_gamma 90
loop_
_space_group_symop_operation_xyz
x,y,z
-x,-y,-z
1/2+x,1/2+y,1/2+z
1/2-x,1/2-y,1/2-z
loop_
_atom_site_label
_atom_site_fract_x
_atom_site_fract_y
_atom_site_fract_z
Fe 0.00000 0.00000 0.00000
`;

/**
 * What is seen below the text of the view: the number of pixels by kind, and
 * a value that changes with any pixel.
 */
const picture = async (view) => {
  const page = view.page();
  const box = await view.locator('canvas').first().boundingBox();
  const top = 90;
  const png = await page.screenshot({
    clip: {
      x: box.x + 2,
      y: box.y + top,
      width: box.width - 4,
      height: box.height - top - 2,
    },
  });
  return page.evaluate(
    async (source) => {
      const image = new Image();
      image.src = source;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
      const out = { drawn: 0, purple: 0, green: 0, orange: 0, sum: 0 };
      for (let i = 0; i < data.length; i += 4) {
        const [r, g, b] = data.slice(i, i + 3);
        if (Math.min(r, g, b) < 235) {
          out.drawn += 1;
          if (r > 60 && b > 60 && g < 0.4 * r && g < 0.4 * b) out.purple += 1;
          if (g > 80 && r < 0.6 * g && b < 0.6 * g) out.green += 1;
          if (r > 120 && g > 0.45 * r && g < 0.9 * r && b < 0.5 * r)
            out.orange += 1;
          out.sum = (out.sum * 31 + i + r + g + b) % 1e9;
        }
      }
      return out;
    },
    `data:image/png;base64,${png.toString('base64')}`
  );
};

const load = async (page, name, text) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  const view = await workspace.addView('Molecule3D');
  await workspace.openSettings(view);
  await page
    .locator('#file')
    .setInputFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(text) });
  await expect(workspace.dialog.locator('[name="molStr"]')).not.toHaveValue('');
  await workspace.submitSettings();
  return view;
};

for (const [name, text, expected] of [
  ['water.mol', WATER, '3 atoms and 2 bonds'],
  ['methanol.xyz', METHANOL_XYZ, '6 atoms and 5 bonds'],
  ['iron.cif', IRON_CIF, '2 atoms and 1 bonds'],
]) {
  test(`a molecule is read from ${name}`, async ({
    userPage: page,
    baseURL,
  }) => {
    // The view must work without other sites, and not tell them about it.
    // (The style of the page loads its font from Google.)
    const elsewhere = [];
    page.on('request', (request) => {
      const url = request.url();
      const isFont = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url);
      if (/^https?:/.test(url) && !url.startsWith(baseURL) && !isFont)
        elsewhere.push(url);
    });
    const view = await load(page, name, text);
    await expect(view).toContainText(`This molecule contains ${expected}.`);
    await expect
      .poll(async () => (await picture(view)).drawn)
      .toBeGreaterThan(2000);
    expect(elsewhere, 'requests to other sites').toEqual([]);
  });
}

test('a file that is not a molecule is reported', async ({
  userPage: page,
}) => {
  const view = await load(page, 'wrong.mol', 'This is not a molecule.');
  await expect(view).toContainText('This is not a proper molecule.');
  await expect(view).toContainText('MOL DATA ERROR');
});

test('the keyboard and the mouse change the drawing', async ({
  userPage: page,
  context,
}) => {
  const view = await load(page, 'water.mol', WATER);
  const canvas = view.locator('canvas').first();
  await expect
    .poll(async () => (await picture(view)).drawn)
    .toBeGreaterThan(2000);
  await expect(view.locator('sub')).toHaveText('2');

  // The keys work while the mouse is over the picture, without a click.
  await canvas.hover({ position: { x: 250, y: 350 } });
  const seen = [(await picture(view)).sum];
  const changesTo = async (key) => {
    const before = (await picture(view)).sum;
    await page.keyboard.press(key);
    await expect
      .poll(async () => (await picture(view)).sum, `the picture after ${key}`)
      .not.toBe(before);
    return picture(view);
  };

  await test.step('five drawing styles', async () => {
    for (const key of ['2', '3', '4', '5'])
      seen.push((await changesTo(key)).sum);
    expect(new Set(seen).size, 'different pictures').toBe(5);
    expect((await changesTo('1')).sum, 'the first style again').toBe(seen[0]);
  });

  await test.step('labels, their size, and the compass', async () => {
    await changesTo('l');
    await changesTo('Shift+Numpad1');
    await changesTo('Shift+Numpad3');
    await changesTo('l');
    await changesTo('c');
    expect((await changesTo('c')).sum, 'all off again').toBe(seen[0]);
  });

  await test.step('walk through the atoms', async () => {
    expect((await changesTo('ArrowRight')).green).toBeGreaterThan(200);
    await expect(view).toContainText('[Selected: O - Oxygen (Z: 8, amu: 15.99');
    await changesTo('ArrowRight');
    await expect(view).toContainText(
      '[Selected: H - Hydrogen (Z: 1, amu: 1.00'
    );
    await changesTo('Escape');
    await expect(view).not.toContainText('Selected');
    expect((await picture(view)).sum, 'nothing selected').toBe(seen[0]);
  });

  await test.step('distance between two atoms', async () => {
    await changesTo('ArrowRight');
    expect((await changesTo('p')).orange).toBeGreaterThan(200);
    await changesTo('ArrowRight');
    await changesTo('p');
    await expect(view).not.toContainText('Selected');
    const { sum, orange } = await picture(view);
    expect(orange).toBeLessThan(200);
    expect(sum, 'the distance is shown').not.toBe(seen[0]);
  });

  await test.step('turn it with the mouse', async () => {
    const before = (await picture(view)).sum;
    await page.mouse.down();
    await page.mouse.move(700, 500, { steps: 5 });
    await page.mouse.up();
    await expect.poll(async () => (await picture(view)).sum).not.toBe(before);
  });

  await test.step('an image in a new tab', async () => {
    await canvas.hover({ position: { x: 250, y: 350 } });
    const [popup] = await Promise.all([
      context.waitForEvent('page'),
      page.keyboard.press('x'),
    ]);
    const url = await popup.locator('iframe, img').first().getAttribute('src');
    expect(url).toMatch(/^data:image\/png;base64,.{1000}/);
    await popup.close();
  });

  await test.step('a double click hides the text', async () => {
    const title = view.getByText('This molecule contains');
    await canvas.dblclick({ position: { x: 250, y: 350 } });
    await expect(title).toBeHidden();
    await canvas.dblclick({ position: { x: 250, y: 350 } });
    await expect(title).toBeVisible();
  });
});

test('a saved molecule opens with its settings', async ({ userPage: page }) => {
  const id = 'molecule1';
  const sources = await (
    await page.request.get('/datamanagement/api/datasource/')
  ).json();
  // The same data as in the source, or the page asks about the difference.
  const main = await (
    await page.request.get(
      `/datamanagement/datasources/${sources[0].id}/content`
    )
  ).json();
  const csrf = (await page.context().cookies()).find(
    (c) => c.name === 'csrftoken'
  ).value;
  const created = await page.request.post('/analysis/api/workspaces/', {
    headers: { 'X-CSRFToken': csrf },
    data: {
      name: `E2E molecule ${randomUUID()}`,
      accessibility: 'pri',
      contents: {
        colorTags: [],
        dataSources: { selectedDataSource: sources[0].id },
        dataset: {
          main,
          [id]: {
            data: WATER,
            fileExt: 'mol',
            name: 'Water',
            formula: 'H2O',
            url: 'https://example.com/water',
          },
        },
        selection: [],
        views: [
          {
            id,
            type: 'molecule3D',
            name: 'Molecule3D',
            properties: {},
            filter: [],
            deps: [],
            settings: {
              options: {
                extent: { width: 420, height: 310 },
                molDrawType: 'van der Waals Spheres',
                bkgCol: '#ffffff',
                txtCol: '#112233',
                bkgGradientEnabled: true,
                bkgGradientCols: ['white', 'red'],
                customAtomColorsEnabled: true,
                customAtomCols: [
                  ['O', 'purple'],
                  ['h', 'green'],
                ],
              },
            },
          },
        ],
      },
    },
  });
  expect(created.status(), await created.text()).toBe(201);
  await page.goto(`/analysis/workspace/${(await created.json()).id}/`);
  const view = page.locator('.view-container');

  await expect(view.getByText('Water', { exact: true })).toHaveCSS(
    'color',
    'rgb(17, 34, 51)'
  );
  await expect(
    view.locator('a[href="https://example.com/water"]')
  ).toBeVisible();
  await expect
    .poll(async () => (await picture(view)).purple)
    .toBeGreaterThan(3000);
  expect((await picture(view)).green).toBeGreaterThan(1000);
  const canvas = view.locator('canvas').first();
  expect(await canvas.boundingBox()).toMatchObject({
    width: expect.closeTo(420, -1),
    height: expect.closeTo(310, -1),
  });
  // The gradient lies behind the molecule.
  const backgrounds = await view
    .locator('*')
    .evaluateAll((all) => all.map((e) => getComputedStyle(e).backgroundImage));
  expect(backgrounds.join()).toMatch(
    /linear-gradient\(135deg, rgb\(255, 255, 255\) 0%, rgb\(255, 0, 0\) 100%\)/
  );
});

test('a saved color cannot load a picture from another site', async ({
  userPage: page,
}) => {
  const outside = 'https://pictures.example.com';
  const requests = [];
  await page.route(`${outside}/**`, (route) => {
    requests.push(route.request().url());
    return route.abort();
  });
  const sources = await (
    await page.request.get('/datamanagement/api/datasource/')
  ).json();
  const main = await (
    await page.request.get(
      `/datamanagement/datasources/${sources[0].id}/content`
    )
  ).json();
  const { value: token } = (await page.context().cookies()).find(
    ({ name }) => name === 'csrftoken'
  );
  const picture = (name) => `url(${outside}/${name}.png)`;
  const view = (id, options) => ({
    id,
    type: 'molecule3D',
    name: 'Molecule3D',
    properties: {},
    filter: [],
    deps: [],
    settings: { options: { extent: { width: 300, height: 200 }, ...options } },
  });
  const data = { data: WATER, fileExt: 'mol', name: 'Water' };
  const created = await page.request.post('/analysis/api/workspaces/', {
    headers: { 'X-CSRFToken': token },
    data: {
      name: `E2E colors ${randomUUID()}`,
      accessibility: 'pri',
      contents: {
        colorTags: [],
        dataSources: { selectedDataSource: sources[0].id },
        dataset: { main, 1: data, 2: data },
        selection: [],
        views: [
          view('1', { bkgCol: picture('solid') }),
          view('2', {
            bkgGradientEnabled: true,
            bkgGradientCols: [
              'white',
              `red), ${picture('gradient')}, linear-gradient(red`,
              'blue',
            ],
          }),
        ],
      },
    },
  });
  expect(created.status(), await created.text()).toBe(201);
  await page.goto(`/analysis/workspace/${(await created.json()).id}/`);
  const views = page.locator('.view-container');
  await expect(views.getByText(/contains 3 atoms/)).toHaveCount(2);
  await page.waitForTimeout(500);
  expect(requests).toEqual([]);
});
