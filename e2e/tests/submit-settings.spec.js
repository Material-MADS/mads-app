import { test, expect } from './fixtures.js';
import { WorkspacePage, coloredPixels } from './workspace-page.js';

test('submitting settings whose column the data source lacks tells which one', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  await workspace.addView('Regression');
  const view = workspace.views.first();
  await workspace.openSettings(view);
  await workspace.chooseColumns('featureColumns', ['temperature']);
  await workspace.chooseColumns('targetColumn', ['yield_c2']);
  await workspace.submitSettings();

  await workspace.selectDataSource('E2E other data');
  await workspace.openSettings(view);
  await workspace.dialog.getByRole('button', { name: 'Submit' }).click();
  const message = page.locator('.ui.modal.visible').last();
  await expect(message).toContainText(
    'The data source has no column "yield_c2"'
  );
  await message.getByRole('button', { name: 'Dismiss' }).click();

  // The settings are still open, to select another column.
  await expect(workspace.dialog).toHaveCount(1);
  await expect(
    workspace.dialog.getByRole('button', { name: 'Submit' })
  ).toBeVisible();
});

test('submitting settings tells which features the data source lacks', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  await workspace.addView('Statistics');
  const view = workspace.views.first();
  await workspace.openSettings(view);
  await workspace.chooseColumns('featureColumns', ['temperature', 'yield_c2']);
  await workspace.submitSettings();

  await workspace.selectDataSource('E2E partial data');
  await workspace.openSettings(view);
  await workspace.dialog.getByRole('button', { name: 'Submit' }).click();
  const message = page.locator('.ui.modal.visible').last();
  await expect(message).toContainText(
    'The data source has no column "yield_c2"'
  );
  await message.getByRole('button', { name: 'Dismiss' }).click();
  await expect(workspace.dialog).toBeHidden();
  await expect(view).toContainText('temperature');
});

test('submitting settings without a column tells to select one', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  const view = await workspace.addView('Histogram');
  await workspace.openSettings(view);
  await workspace.dialog.getByRole('button', { name: 'Submit' }).click();
  const message = page.locator('.ui.modal.visible').last();
  await expect(message).toContainText('Please select the target columns');
  await message.getByRole('button', { name: 'Dismiss' }).click();

  // The settings are still open, to select one.
  await workspace.chooseColumns('targetColumns', ['temperature']);
  await workspace.submitSettings();
  await expect.poll(() => coloredPixels(view)).toBeGreaterThan(1000);
});
