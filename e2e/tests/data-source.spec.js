import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

test('a network belongs to the data source it was made with', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  const view = await workspace.addView('NodeGraph');
  const title = view.locator('#networkTitle');
  const sampleTitle = await title.textContent();
  await workspace.openSettings(view);
  await workspace.chooseColumns('sourceNodeColumn', ['catalyst']);
  await workspace.chooseColumns('targetNodeColumn', ['temperature']);
  await workspace.chooseColumns('linkWeightColumn', ['yield_c2']);
  await workspace.submitSettings();
  const graphTitle = "Node Graph for 'E2E data' data";
  await expect(title).toHaveText(graphTitle);

  // Selecting other data brings back the sample graph.
  await workspace.selectDataSource('E2E public data');
  await expect(title).toHaveText(sampleTitle);

  // Also after the views were made again. The title of a graph comes a moment
  // later than the graph, so give a wrong one the time to appear.
  const staysSample = async () => {
    await expect(title).toHaveText(sampleTitle);
    await page.waitForTimeout(1500);
    await expect(title).toHaveText(sampleTitle);
  };
  await page.getByRole('button', { name: 'Enable Mobility' }).click();
  await expect(view.locator('.the-drag-handle')).toBeVisible();
  await staysSample();
  await workspace.save(`E2E ${randomUUID()}`);
  await page.reload();
  await staysSample();

  await workspace.selectDataSource('E2E data');
  await expect(title).toHaveText(graphTitle);
});

test('a network saved without its data source belongs to the selected one', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  // What versions up to 2.2.0 saved.
  let removed;
  await page.route('**/analysis/api/workspaces/', async (route) => {
    if (route.request().method() !== 'POST') return route.continue();
    const body = route.request().postDataJSON();
    const { data } = body.contents.views[0].settings;
    removed = data.dataSource;
    delete data.dataSource;
    return route.continue({ postData: body });
  });
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  const view = await workspace.addView('NodeGraph');
  const title = view.locator('#networkTitle');
  const sampleTitle = await title.textContent();
  await workspace.openSettings(view);
  await workspace.chooseColumns('sourceNodeColumn', ['catalyst']);
  await workspace.chooseColumns('targetNodeColumn', ['temperature']);
  await workspace.chooseColumns('linkWeightColumn', ['yield_c2']);
  await workspace.submitSettings();
  await workspace.save(`E2E ${randomUUID()}`);
  expect(removed).toBeTruthy();
  await page.reload();
  await expect(title).toHaveText("Node Graph for 'E2E data' data");

  await workspace.selectDataSource('E2E public data');
  await page.getByRole('button', { name: 'Enable Mobility' }).click();
  await expect(view.locator('.the-drag-handle')).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(title).toHaveText(sampleTitle);
});
