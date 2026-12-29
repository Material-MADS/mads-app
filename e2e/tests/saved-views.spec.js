import { randomUUID } from 'node:crypto';

import { test, expect } from './fixtures.js';
import { coloredPixels } from './workspace-page.js';

// Save a workspace with one view through the API, as the page saves it.
const saveWorkspace = async (
  page,
  baseURL,
  { type, settings, data, colorTags = [] }
) => {
  const sources = await (
    await page.request.get('/datamanagement/api/datasource/')
  ).json();
  const source = sources.find((s) => s.name.startsWith('E2E data'));
  const main = await (
    await page.request.get(`/datamanagement/datasources/${source.id}/content`)
  ).json();
  const csrf = (await page.context().cookies()).find(
    (c) => c.name === 'csrftoken'
  ).value;
  const created = await page.request.post('/analysis/api/workspaces/', {
    headers: { 'X-CSRFToken': csrf, Referer: baseURL },
    data: {
      name: `E2E ${type} ${randomUUID()}`,
      contents: {
        colorTags,
        dataSources: { selectedDataSource: source.id },
        dataset: { main, view1: data },
        selection: [],
        views: [
          {
            id: 'view1',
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
  return `/analysis/workspace/${(await created.json()).id}/`;
};

const extent = { width: 500, height: 300 };

for (const [count, values] of [
  ['one category', [4]],
  ['two categories', [3, 1]],
  ['three categories', [3, 2, 1]],
]) {
  test(`a pie chart with ${count} is drawn`, async ({
    userPage: page,
    baseURL,
  }) => {
    const url = await saveWorkspace(page, baseURL, {
      type: 'pie',
      // The view drops its data when the source has no such column.
      settings: {
        targetColumn: 'temperature',
        mappings: { dimensions: 'n', values: 'v' },
        options: { extent },
      },
      data: { n: ['a', 'b', 'c'].slice(0, values.length), v: values },
    });
    await page.goto(url);
    const canvas = page.locator('.view-container canvas').first();
    await expect(canvas).toBeVisible();
    // Every slice tells its share when the mouse is over it.
    const box = await canvas.boundingBox();
    const seen = new Set();
    await expect(async () => {
      for (let i = 0; i < 12; i += 1) {
        const angle = (i / 12) * 2 * Math.PI + 0.1;
        await page.mouse.move(
          box.x + box.width / 2 + 40 * Math.cos(angle),
          box.y + box.height / 2 + 40 * Math.sin(angle)
        );
        const tooltip = page.locator('.bk-tooltip', { hasText: '%' });
        if (await tooltip.isVisible())
          seen.add((await tooltip.innerText()).match(/n:\s*([abc])/)?.[1]);
      }
      expect([...seen].sort()).toEqual(['a', 'b', 'c'].slice(0, values.length));
    }).toPass({ timeout: 15_000 });
  });
}

test('a gene view shows its table when the list of data sources arrives last', async ({
  userPage: page,
  baseURL,
}) => {
  const url = await saveWorkspace(page, baseURL, {
    type: 'catalystGene',
    settings: { options: { extent } },
    data: {
      scaledData: { a: [1] },
      visualizationMethod: 'Table',
      areaData: {},
      dfDistanceIntroduced: { distance: [1], gene: ['ABC'] },
    },
  });
  const opened = page.waitForResponse('**/analysis/api/workspaces/*/');
  await page.route('**/datamanagement/api/datasource/', async (route) => {
    await opened;
    // Let the page draw the workspace first.
    await page.waitForTimeout(1000);
    await route.continue();
  });
  const listed = page.waitForResponse('**/datamanagement/api/datasource/');
  await page.goto(url);
  await listed;
  await expect(
    page.locator('.view-container .slick-cell', { hasText: 'ABC' })
  ).toBeVisible();
});

const tag = { id: 'tag1', color: '#00aa00', itemIndices: [0, 1] };

test('a bar chart is drawn when the workspace has a color tag', async ({
  userPage: page,
  baseURL,
}) => {
  const url = await saveWorkspace(page, baseURL, {
    type: 'bar',
    settings: {
      mappings: { dimension: 'temperature', measures: ['yield_c2'] },
      options: { extent, barType: 'Vertical' },
      data: { temperature: ['700', '710', '720'], yield_c2: [5, 5.5, 6] },
    },
    colorTags: [tag],
  });
  await page.goto(url);
  await expect
    .poll(() => coloredPixels(page.locator('.view-container')))
    .toBeGreaterThan(1000);
});

test('an MLP chart filtered by a color tag shows only the tagged points', async ({
  userPage: page,
  baseURL,
}) => {
  const values = Array.from({ length: 20 }, (_, i) => 5 + i * 0.5);
  const draw = async (filter) => {
    await page.goto(
      await saveWorkspace(page, baseURL, {
        type: 'mlp',
        settings: {
          filter,
          metric: 'True vs Predict',
          featureColumns: ['temperature'],
          targetColumn: 'yield_c2',
          mappings: { x: 'yield_c2', y: 'yield_c2--Predicted' },
          options: { extent },
        },
        data: { d1: { Predict: values, True: values }, d2: {} },
        colorTags: [tag],
      })
    );
    const view = page.locator('.view-container');
    await expect.poll(() => coloredPixels(view)).toBeGreaterThan(100);
    return coloredPixels(view);
  };
  const all = await draw([]);
  expect(await draw([tag.id])).toBeLessThan(all);
});

test('an MLP learning curve is drawn whatever the filter', async ({
  userPage: page,
  baseURL,
}) => {
  const url = await saveWorkspace(page, baseURL, {
    type: 'mlp',
    settings: {
      filter: [tag.id],
      metric: 'Loss',
      featureColumns: ['temperature'],
      targetColumn: 'yield_c2',
      mappings: { x: 'yield_c2', y: 'yield_c2--Predicted' },
      options: { extent },
    },
    data: { d1: { epoch: [1, 2, 3], Loss: [3, 2, 1] }, d2: {} },
    colorTags: [tag],
  });
  await page.goto(url);
  await expect
    .poll(() => coloredPixels(page.locator('.view-container')))
    .toBeGreaterThan(100);
});
