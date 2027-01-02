import { expect, test } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

const openView = async (page, name) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  return { workspace, view: await workspace.addView(name) };
};
const popup = (page) => page.locator('.ui.popup.visible');

test('an explanation is shown while the mouse is on its sign', async ({
  userPage: page,
}) => {
  const { workspace, view } = await openView(page, 'Bar');
  await workspace.openSettings(view);
  const { dialog } = workspace;
  const signs = dialog.getByText('ⓘ');
  const sign = signs.nth(1);
  await sign.scrollIntoViewIfNeeded();
  await sign.hover();
  await expect(popup(page)).toBeVisible();

  // Above the sign, and its left side on that of the sign
  const at = await sign.boundingBox();
  const shown = await popup(page).boundingBox();
  expect(shown.y + shown.height).toBeLessThanOrEqual(at.y + 1);
  expect(at.y - shown.y - shown.height).toBeLessThan(20);
  expect(Math.abs(shown.x - at.x)).toBeLessThan(2);
  // and over the dialog
  const isOnTop = await popup(page).evaluate((node) => {
    const { x, y, width, height } = node.getBoundingClientRect();
    const top = document.elementFromPoint(x + width / 2, y + height / 2);
    return node.contains(top);
  });
  expect(isOnTop).toBe(true);

  await dialog.locator('.header').first().hover();
  await expect(popup(page)).toHaveCount(0);
});

test('an explanation opens to the side with room', async ({
  userPage: page,
}) => {
  const { workspace, view } = await openView(page, 'Bar');
  const inWindow = async () => {
    const { x, y, width, height } = await popup(page).boundingBox();
    const window = page.viewportSize();
    expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(window.width);
    expect(y + height).toBeLessThanOrEqual(window.height);
    return { x, y, width, height };
  };

  // To the left of a sign at the right side of the window
  const about = view.getByText('ⓘ').first();
  const { x, width } = await about.boundingBox();
  await page.setViewportSize({ width: Math.ceil(x + width) + 5, height: 720 });
  await about.hover();
  await expect(popup(page)).toContainText('About');
  await inWindow();
  await page.mouse.move(5, 5);
  await expect(popup(page)).toHaveCount(0);

  // Below a sign at the upper side
  await page.setViewportSize({ width: 1280, height: 400 });
  await workspace.openSettings(view);
  const sign = workspace.dialog.getByText('ⓘ').nth(1);
  await sign.evaluate((node) => node.scrollIntoView({ block: 'start' }));
  await sign.hover();
  await expect(popup(page)).toBeVisible();
  const at = await sign.boundingBox();
  expect((await inWindow()).y).toBeGreaterThanOrEqual(at.y + at.height - 1);
});

test('the link in an explanation can be reached', async ({
  userPage: page,
}) => {
  const { workspace, view } = await openView(page, 'Atomic Structure Editor');
  const notice = workspace.dialog.getByRole('button', { name: 'Dismiss' });
  if (await notice.isVisible()) await notice.click();
  await workspace.openSettings(view);
  await workspace.dialog.getByText('ⓘ').first().hover();
  const link = popup(page).getByRole('link', { name: 'ASE documentation' });
  await expect(link).toBeVisible();
  const { x, y, width, height } = await link.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2, { steps: 8 });
  await page.waitForTimeout(500);
  await expect(link).toBeVisible();
  await page.mouse.move(5, 5);
  await expect(popup(page)).toHaveCount(0);
});

test('a button with an explanation still works', async ({ userPage: page }) => {
  const { workspace, view } = await openView(page, 'Bar');
  const button = view.locator('button:has(i.configure)');
  await button.hover();
  await expect(popup(page)).toHaveText('Configure');
  await button.click();
  await expect(popup(page)).toHaveCount(0);
  await expect(workspace.dialog).toBeVisible();
});
