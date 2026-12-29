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
  await expect(title).toHaveText("Node Graph for 'E2E data' data");

  // Selecting other data brings back the sample graph.
  await workspace.selectDataSource('E2E public data');
  await expect(title).toHaveText(sampleTitle);
});
