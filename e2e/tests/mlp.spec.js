import { test, expect } from './fixtures.js';
import { WorkspacePage, coloredPixels } from './workspace-page.js';

const DATA_SOURCE = 'E2E data';

// Selecting points on a chart passes the selection to the other views. The
// MLP chart assigned to its callback instead of calling it, which throws.
test('points can be selected on the MLP chart', async ({ userPage: page }) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource(DATA_SOURCE);
  const mlp = await workspace.addView('MLP');

  await workspace.openSettings(mlp);
  // True vs Predict draws a point per row, which is what can be selected
  // (and needs no split mode).
  await workspace.chooseColumns('metric', ['True vs Predict']);
  await workspace.chooseColumns('featureColumns', ['temperature']);
  await workspace.chooseColumns('targetColumn', ['yield_c2']);
  const calculated = page.waitForResponse('**/analysis/api/view-update');
  await workspace.submitSettings();
  expect((await calculated).status()).toBe(200);
  await expect.poll(() => coloredPixels(mlp)).toBeGreaterThan(100);

  // Drag a box across the whole plot with Bokeh's Box Select tool.
  await mlp.locator('[title="Box Select"]').first().click();
  const box = await mlp.locator('canvas').first().boundingBox();
  await page.mouse.move(box.x + 5, box.y + 5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width - 5, box.y + box.height - 5, {
    steps: 10,
  });
  await page.mouse.up();
});
