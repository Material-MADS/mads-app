import { expect, test } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

const openSettings = async (page, name) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  await workspace.openSettings(await workspace.addView(name));
  return workspace;
};

test('Escape closes an open list, then the settings', async ({
  userPage: page,
}) => {
  const { dialog } = await openSettings(page, 'Regression');
  for (const name of ['featureColumns', 'method']) {
    const list = dialog.locator(`[name="${name}"]`);
    await list.click();
    await expect(list.getByRole('listbox')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(list.getByRole('listbox')).toBeHidden();
    await expect(dialog).toBeVisible();
  }
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('Escape closes the uppermost dialog only', async ({ userPage: page }) => {
  const workspace = await openSettings(page, 'Regression');
  const { dialog } = workspace;
  await workspace.chooseColumns('featureColumns', ['temperature']);
  await workspace.chooseColumns('targetColumn', ['yield_c2']);
  await dialog.getByRole('button', { name: 'Save model' }).click();
  await expect(dialog).toHaveCount(2);
  await dialog.last().getByPlaceholder('Enter Model name...').press('Escape');
  await expect(dialog).toHaveCount(1);
  await expect(dialog.getByRole('button', { name: 'Submit' })).toBeVisible();
  // The page behind is still dark and does not scroll.
  await expect(page.locator('body')).toHaveClass(/dimmed/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.locator('body')).not.toHaveClass(/dimm/);
});

test('a message stays until it is dismissed, and the settings below it too', async ({
  userPage: page,
}) => {
  const { dialog } = await openSettings(page, 'Histogram');
  await dialog.getByRole('button', { name: 'Submit' }).click();
  await expect(dialog).toHaveCount(2);
  await page.keyboard.press('Escape');
  await page.mouse.click(5, 5);
  await expect(dialog).toHaveCount(2);
  await dialog.last().getByRole('button', { name: 'Dismiss' }).click();
  await expect(dialog).toHaveCount(1);
  await expect(dialog.getByRole('button', { name: 'Submit' })).toBeVisible();
});

test('a click beside the settings closes them, but not the end of a drag', async ({
  userPage: page,
}) => {
  const { dialog } = await openSettings(page, 'Histogram');
  const title = await dialog.locator('.header').first().boundingBox();
  await page.mouse.move(title.x + 30, title.y + title.height / 2);
  await page.mouse.down();
  await page.mouse.move(5, 5, { steps: 5 });
  await page.mouse.up();
  await expect(dialog).toBeVisible();
  await page.mouse.click(5, 5);
  await expect(dialog).toBeHidden();
});

test('settings taller than the window can be scrolled to the end', async ({
  userPage: page,
}) => {
  const { dialog } = await openSettings(page, 'Regression');
  const middle = async () => {
    const { y, height } = await dialog.boundingBox();
    return Math.abs(y + height / 2 - page.viewportSize().height / 2);
  };

  // With room for all of it, it is in the middle.
  await page.setViewportSize({ width: 1280, height: 2500 });
  await expect(page.locator('body')).not.toHaveClass(/scrolling/);
  await expect.poll(middle).toBeLessThan(2);

  await page.setViewportSize({ width: 1280, height: 400 });
  await expect(page.locator('body')).toHaveClass(/scrolling/);
  expect((await dialog.boundingBox()).y).toBeGreaterThanOrEqual(0);
  const cancel = dialog.getByRole('button', { name: 'Cancel' });
  await expect(cancel).not.toBeInViewport();
  await page.mouse.move(640, 200);
  await page.mouse.wheel(0, 5000);
  await expect(cancel).toBeInViewport({ ratio: 1 });
  await cancel.click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('body')).not.toHaveClass(/scrolling|dimm/);
});
