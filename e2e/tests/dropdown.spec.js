import { expect, test } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

// The unit tests run the development build of Downshift, and the production
// build tells its changes in another way, so go through the keys here too.
test('the lists in the settings work with the keys', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  const view = await workspace.addView('Regression');
  await workspace.openSettings(view);
  const field = (name) => workspace.dialog.locator(`[name="${name}"]`);

  await test.step('one value, found by typing', async () => {
    const target = field('targetColumn');
    await target.click();
    await page.keyboard.type('YIELD');
    await expect(target.getByRole('option')).toHaveText(['yield_c2']);
    await page.keyboard.press('Enter');
    await expect(target.getByRole('listbox')).toBeHidden();
    await expect(target.locator('> .text')).toHaveText('yield_c2');
  });

  await test.step('several values one after another', async () => {
    const features = field('featureColumns');
    await features.click();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await expect(features.locator('> .label')).toHaveText([
      'index',
      'temperature',
    ]);
    await page.keyboard.press('Backspace');
    await expect(features.locator('> .label')).toHaveText(['index']);
  });
});

test('a list without room below opens upward', async ({ userPage: page }) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  const view = await workspace.addView('HeatMap');
  await workspace.openSettings(view);
  const list = workspace.dialog.locator('[name="options.colorMap"]');
  // Put the field at the lower edge of the window.
  const { y, height } = await list.boundingBox();
  await page.setViewportSize({ width: 1280, height: Math.ceil(y + height) });
  await list.scrollIntoViewIfNeeded();
  await list.click();
  const field = await list.boundingBox();
  const menu = await list.getByRole('listbox').boundingBox();
  const room = page.viewportSize().height - field.y - field.height;
  if (room < menu.height) expect(menu.y).toBeLessThan(field.y);
  else expect(menu.y).toBeGreaterThan(field.y);
  expect(room).toBeLessThan(menu.height);
});
