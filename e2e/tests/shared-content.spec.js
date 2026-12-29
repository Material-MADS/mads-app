import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

// Anyone can share a workspace or a data source, so everything in them is
// text from a stranger: names, columns, cells, options and results. A view may
// show it, but the browser of the visitor must not run it.
//
// Each piece of content below reports its own name in window.ran if it runs.
const GIF = 'data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=';
const report = (name) => `(window.ran=window.ran||[]).push('${name}')`;
const markup = (name) => `<img src="${GIF}" onload="${report(name)}">`;
// The same, for a value that lands inside a quoted attribute.
const attribute = (name) => `red"'>${markup(name)}`;

const extent = { width: 500, height: 300 };
const tag = { id: 't', color: attribute('color tag'), itemIndices: [0] };
const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"
  width="200px" height="100px" onload="${report('molecule drawing')}">
  <defs><circle id="dot" r="20"/></defs><use xlink:href="#dot" x="50" y="50"/></svg>`;

// Move the mouse over a drawing until the given element appears.
const hoverUntilVisible = async (page, canvas, element) => {
  await expect(canvas).toBeVisible();
  const box = await canvas.boundingBox();
  for (let y = 0.5; y < 0.9; y += 0.1) {
    for (let x = 0.1; x < 0.9; x += 0.02) {
      await page.mouse.move(box.x + box.width * x, box.y + box.height * y);
      if (await element.isVisible()) return;
    }
  }
  await expect(element).toBeVisible({ timeout: 1000 });
};

// type: the view; settings and data: what the workspace saved for it;
// check: what the visitor must still see.
const VIEWS = [
  {
    type: 'table',
    settings: { columns: [], options: { extent } },
    check: async (view) => {
      await expect(
        view.locator('.slick-column-name', { hasText: 'onload' })
      ).toBeVisible();
      await expect(
        view.locator('.slick-cell', { hasText: 'onload' })
      ).toBeVisible();
    },
  },
  {
    type: 'statistics',
    settings: { options: { extent } },
    data: {
      columns: [markup('statistics column')],
      data: [{ [markup('statistics column')]: 1 }],
    },
    check: (view) =>
      expect(
        view.locator('.slick-column-name', { hasText: 'onload' })
      ).toBeVisible(),
  },
  {
    type: 'moltable',
    settings: { columns: [], smiles_columns: ['drawing'], options: { extent } },
    data: {
      data: {
        data: [
          {
            [markup('molecule column')]: markup('molecule cell'),
            drawing: svg,
          },
        ],
      },
    },
    check: async (view) => {
      await expect(
        view.locator('.slick-cell', { hasText: 'onload' })
      ).toBeVisible();
      const drawing = view.locator('.slick-cell img');
      await expect(drawing).toBeVisible();
      expect(
        await drawing.evaluate((img) =>
          img.decode().then(() => img.naturalWidth)
        )
      ).toBe(200);
    },
  },
  {
    type: 'descriptors',
    settings: { columns: [], options: { extent } },
    data: {
      data_desc: [{ [markup('descriptor column')]: markup('descriptor cell') }],
    },
    check: (view) =>
      expect(view.locator('.slick-cell', { hasText: 'onload' })).toBeVisible(),
  },
  {
    type: 'catalystGene',
    settings: { options: { extent } },
    data: {
      scaledData: { a: [1] },
      visualizationMethod: 'Table',
      areaData: {},
      dfDistanceIntroduced: {
        distance: [1],
        [markup('gene column')]: [markup('gene cell')],
      },
    },
    check: (view) =>
      expect(view.locator('.slick-cell', { hasText: 'onload' })).toBeVisible(),
  },
  {
    type: 'pie',
    // Bokeh shows a column as HTML when "{safe}" follows its name.
    settings: {
      targetColumn: 'plain',
      mappings: { dimensions: 'n{safe}', values: 'v' },
      options: { extent },
    },
    data: {
      n: Array(3).fill(markup('pie tooltip')),
      'n{safe}': ['a', 'b', 'c'],
      v: [3, 1, 2],
    },
    check: async (view, page) => {
      const tooltip = view.locator('.bk-tooltip', { hasText: '%' });
      await hoverUntilVisible(page, view.locator('canvas').first(), tooltip);
      await expect(tooltip).toContainText(/n\{safe\}: [abc]/);
    },
  },
  {
    title: 'pie, with markup in its categories',
    type: 'pie',
    settings: {
      targetColumn: 'plain',
      mappings: { dimensions: 'n', values: 'v' },
      options: { extent },
    },
    data: {
      n: ['a', 'b', 'c'].map((n) => n + markup('pie category')),
      v: [3, 1, 2],
    },
    check: async (view, page) => {
      const tooltip = view.locator('.bk-tooltip', { hasText: '%' });
      await hoverUntilVisible(page, view.locator('canvas').first(), tooltip);
      await expect(tooltip).toContainText('onload');
    },
  },
  {
    type: 'notes',
    settings: {
      options: {
        extent,
        title: 'Note',
        content:
          '<p><strong>bold</strong> <em>italic</em> <u>underlined</u></p><ul><li>item</li></ul>' +
          '<p><a href="https://example.com/" rel="noopener noreferrer" target="_blank">good link</a> ' +
          `<a href="javascript:window.ran=['note link']">bad link</a>${markup('note')}</p>`,
      },
    },
    check: async (view, page) => {
      // What the editor makes stays as it was.
      for (const [selector, text] of [
        ['strong', 'bold'],
        ['em', 'italic'],
        ['u', 'underlined'],
        ['ul li', 'item'],
      ])
        await expect(view.locator(selector, { hasText: text })).toBeVisible();
      const link = view.getByRole('link', { name: 'good link' });
      await expect(link).toHaveAttribute('href', 'https://example.com/');
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(view.locator('a[href^="javascript"]')).toHaveCount(0);
      const download = page.waitForEvent('download');
      await view.getByRole('button', { name: 'TXT' }).click();
      await download;
      await view.locator('button:has(i.configure)').click();
      await expect(page.locator('.ql-editor strong')).toHaveText('bold');
    },
  },
  {
    type: 'molecule3D',
    settings: { options: { extent, title: markup('molecule title') } },
    // No digits in this one: the view puts each number in a formula in <sub>.
    data: {
      formula: `C6H12O6<style onload="${report('formula')}"></style>`,
      url: "javascript:window.ran=['molecule link']",
    },
    check: async (view) => {
      await expect(view.locator('[name="cd-overlayTxt1"]')).toContainText(
        'onload'
      );
      await expect(
        view.locator('[name="cd-overlayTxt2"] sub').first()
      ).toHaveText('6');
      await expect(view.locator('a[href^="javascript"]')).toHaveCount(0);
    },
  },
  {
    type: 'nodeGraph',
    settings: {
      options: {
        extent,
        title: markup('graph title'),
        border: attribute('graph border'),
        links: { baseLength: 100, minLength: 10 },
        graphLayout: {},
        nodes: { staticSize: 100 },
      },
    },
    data: {
      linkList: [
        { sn: markup('graph node'), tn: markup('graph neighbour'), lw: 1 },
      ],
    },
    check: async (view, page) => {
      // The title becomes the name of the data source after a second.
      await expect(view.locator('#networkTitle')).toContainText(
        'E2E markup <img'
      );
      const info = page.locator('#infoPopup', { hasText: 'Number of Links' });
      await hoverUntilVisible(page, view.locator('canvas').first(), info);
      await expect(info).toContainText('onload');
    },
  },
  {
    type: 'networkAnalysis',
    settings: { options: { extent } },
    data: {
      linkList: [
        { sn: markup('network node'), tn: markup('network neighbour'), lw: 1 },
      ],
      cerl: {},
      clusters: {},
      remainLonelyNodes: false,
    },
    check: async (view, page) => {
      const nodes = view.locator('svg circle');
      await expect(nodes).toHaveCount(2);
      await nodes.first().dispatchEvent('mouseover');
      await expect(
        page.locator('.tooltip', { hasText: 'Link count' })
      ).toContainText('onload');
      await nodes.first().dispatchEvent('click', { ctrlKey: true });
      await nodes.last().dispatchEvent('click', { ctrlKey: true });
      await expect(page.locator('#infoPopup')).toContainText('onload');
    },
  },
  {
    type: 'imageView',
    settings: {
      options: {
        extent: { width: attribute('image width') },
        title: 'Picture',
        imgData: GIF,
        border: { color: attribute('image border'), style: 'solid', size: 1 },
        pad: attribute('image padding'),
        skImg: { isEnabled: false },
        cssFilters: { isEnabled: false },
      },
    },
    check: (view) => expect(view.getByText('Picture')).toBeVisible(),
  },
  {
    type: 'cadsies',
    settings: {
      options: {
        extent,
        extentUnit: { width: 'px', height: 'px' },
        enableDemoSampleData: true,
        ws: `<div id="object1" class="draggable tooltip" data-template-id="0" data-cp="{}"
          style="position: absolute; left: 20px">kept${markup('mini app')}</div>`,
      },
    },
    check: async (view) => {
      const object = view.locator('#object1');
      await expect(object).toContainText('kept');
      await expect(object).toHaveAttribute('data-cp', '{}');
      await expect(object).toHaveCSS('left', '20px');
    },
  },
  {
    type: 'tensorflow',
    settings: { options: { extent: { width: attribute('tensorflow width') } } },
    check: (view) => expect(view.locator('.tfBody')).toBeAttached(),
  },
  {
    type: 'cads_component_template',
    settings: {
      options: {
        something: 'Something',
        anotherThing: markup('template option'),
        extent: { width: attribute('template width') },
      },
    },
    data: { content: markup('template answer') },
    check: (view) =>
      expect(view.getByText('Server Say')).toContainText('onload'),
  },
  {
    title: 'the ID of a view',
    type: 'cads_component_template',
    id: attribute('view ID'),
    settings: { options: { extent } },
    data: { content: 'answer' },
    check: (view) => expect(view.getByText('Server Say')).toBeVisible(),
  },
];

test.describe('content of a shared workspace is shown, not run', () => {
  for (const {
    type,
    title = type,
    id = 'view1',
    settings,
    data,
    check,
  } of VIEWS) {
    test(title, async ({ userPage, browser, baseURL }) => {
      const { request } = userPage;
      const sources = await (
        await request.get('/datamanagement/api/datasource/')
      ).json();
      const source = sources.find((s) => s.name.startsWith('E2E markup'));
      const main = await (
        await request.get(`/datamanagement/datasources/${source.id}/content`)
      ).json();

      const csrf = (await userPage.context().cookies()).find(
        (c) => c.name === 'csrftoken'
      ).value;
      const created = await request.post('/analysis/api/workspaces/', {
        headers: { 'X-CSRFToken': csrf, Referer: baseURL },
        data: {
          name: `E2E ${type} ${randomUUID()}`,
          accessibility: 'pub',
          contents: {
            colorTags: [tag],
            dataSources: { selectedDataSource: source.id },
            dataset: { main, [id]: data },
            selection: [],
            views: [
              {
                id,
                type,
                name: type,
                settings,
                properties: {},
                filter: [],
                deps: [],
              },
            ],
          },
        },
      });
      expect(created.status(), await created.text()).toBe(201);

      const context = await browser.newContext({ baseURL });
      const visitor = await context.newPage();
      // The gene view stays empty if the list of data sources arrives last.
      const listed = visitor.waitForResponse(
        '**/datamanagement/api/datasource/'
      );
      await visitor.route('**/analysis/api/workspaces/*/', async (route) => {
        await listed;
        await route.continue();
      });
      await visitor.goto(`/analysis/workspace/${(await created.json()).id}/`);
      const view = visitor.locator('.view-container');
      await expect(view).toHaveCount(1);
      // Soft, so that a failure also tells what ran.
      const shown = await check(view, visitor).then(
        () => '',
        (error) => error.message
      );
      await visitor.waitForTimeout(500);
      expect
        .soft(
          await visitor.evaluate(() => window.ran ?? []),
          'content that ran'
        )
        .toEqual([]);
      expect(shown, 'what the visitor sees').toBe('');
      await context.close();
    });
  }

  test('the page of a data source', async ({ userPage: page }) => {
    const sources = await (
      await page.request.get('/datamanagement/api/datasource/')
    ).json();
    const source = sources.find((s) => s.name.startsWith('E2E markup'));
    await page.goto('/datamanagement/');
    await expect(page.getByRole('link', { name: 'E2E markup' })).toBeVisible();
    await page.goto(`/datamanagement/datasources/${source.id}/`);
    await expect(
      page.locator('#example th', { hasText: 'onload' })
    ).toBeVisible();
    await expect(
      page.locator('#example td', { hasText: 'onload' })
    ).toBeVisible();
    await page.waitForTimeout(500);
    expect(
      await page.evaluate(() => window.ran ?? []),
      'content that ran'
    ).toEqual([]);
  });
});

// 3Dmol.js looks through a page that has just loaded for elements of this class
// and runs the code in them. The page is held back until 3Dmol.js is there.
test('the molecule viewer does not run code from the page', async ({
  userPage: page,
  baseURL,
}) => {
  const sources = await (
    await page.request.get('/datamanagement/api/datasource/')
  ).json();
  const source = sources.find((s) => s.name.startsWith('E2E data'));
  const main = await (
    await page.request.get(`/datamanagement/datasources/${source.id}/content`)
  ).json();
  const view = (id, type, settings) => ({
    id,
    type,
    name: type,
    settings,
    properties: {},
    filter: [],
    deps: [],
  });
  const csrf = (await page.context().cookies()).find(
    (c) => c.name === 'csrftoken'
  ).value;
  const created = await page.request.post('/analysis/api/workspaces/', {
    headers: { 'X-CSRFToken': csrf, Referer: baseURL },
    data: {
      name: `E2E viewer ${randomUUID()}`,
      contents: {
        colorTags: [],
        dataSources: { selectedDataSource: source.id },
        dataset: {
          main,
          1: { data: '1\n\nO 0 0 0\n', fileExt: 'xyz', formula: 'O' },
        },
        selection: [],
        views: [
          view('1', 'molecule3D', { options: { extent, title: 'Oxygen' } }),
          view('2', 'cadsies', {
            options: {
              extent,
              extentUnit: { width: 'px', height: 'px' },
              enableDemoSampleData: true,
              ws: `<div id="planted" class="viewer_3Dmoljs" data-element="planted"
                data-type="xyz" data-callback="${report('3Dmol callback')}">1\n\nO 0 0 0\n</div>`,
            },
          }),
        ],
      },
    },
  });
  expect(created.status(), await created.text()).toBe(201);

  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  await page.route('**/held.gif', async (route) => {
    await held;
    await route.fulfill({
      contentType: 'image/gif',
      body: Buffer.from(GIF.split(',')[1], 'base64'),
    });
  });
  await page.addInitScript(() => {
    document.addEventListener('DOMContentLoaded', () => {
      document.body.append(Object.assign(new Image(), { src: '/held.gif' }));
    });
  });
  await page.goto(`/analysis/workspace/${(await created.json()).id}/`, {
    waitUntil: 'commit',
  });
  await expect(page.getByText('This molecule contains 1 atoms')).toBeVisible();
  await expect(page.locator('#planted')).toBeAttached();
  expect(await page.evaluate(() => document.readyState)).toBe('interactive');
  release();
  await page.waitForLoadState('load');
  await page.waitForTimeout(500);
  expect(
    await page.evaluate(() => window.ran ?? []),
    'content that ran'
  ).toEqual([]);
});

test('a note keeps its text and formatting while it is edited', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  const view = await workspace.addView('Notes');
  await workspace.openSettings(view);
  const editor = page.locator('.ql-editor');
  await editor.click();
  await page.keyboard.type('plain ');
  await page.keyboard.press('ControlOrMeta+b');
  await page.keyboard.type('bold');
  await page.keyboard.press('ControlOrMeta+b');
  await page.keyboard.type(' & <tag> link');
  for (let i = 0; i < 4; i += 1) await page.keyboard.press('Shift+ArrowLeft');
  await page.locator('.ql-toolbar .ql-link').click();
  await page
    .locator('.ql-tooltip input[type="text"]')
    .fill('https://example.com/');
  await page.keyboard.press('Enter');
  // The caret stays where it is put.
  await editor.click();
  await page.keyboard.press(
    process.platform === 'darwin' ? 'Meta+ArrowUp' : 'Control+Home'
  );
  await page.keyboard.type('Very ');
  await workspace.submitSettings();
  await expect(view).toContainText('Very plain bold & <tag> link');
  await expect(view.locator('strong')).toHaveText('bold');
  await expect(view.getByRole('link', { name: 'link' })).toHaveAttribute(
    'href',
    'https://example.com/'
  );
});
