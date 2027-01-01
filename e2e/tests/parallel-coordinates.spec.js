import { test, expect } from './fixtures.js';
import { WorkspacePage, coloredPixels } from './workspace-page.js';

test('parallel coordinates draw the rows, and an axis can be brushed', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  const view = await workspace.addView('Parallel Coordinates');
  // The three columns and the index.
  await expect(view.locator('.dimension')).toHaveCount(4);
  const drawn = () => coloredPixels(view);
  await expect.poll(drawn).toBeGreaterThan(1000);
  const all = await drawn();

  const brush = view.locator('.dimension .brush').nth(1);
  const { x, y, width, height } = await brush.boundingBox();
  await page.mouse.move(x + width / 2, y + height * 0.2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2, y + height * 0.5, { steps: 5 });
  await page.mouse.up();
  // The rows in the brush are drawn on top of the others.
  await expect.poll(drawn).not.toBe(all);
  expect(await drawn()).toBeGreaterThan(1000);
});
