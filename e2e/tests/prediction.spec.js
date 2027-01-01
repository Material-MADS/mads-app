import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures.js';
import { WorkspacePage, coloredPixels } from './workspace-page.js';

// In "E2E data" (seed.py), yield_c2 = 5 + 0.05 * (temperature - 700) exactly,
// so a linear regression fits it perfectly.
const DATA_SOURCE = 'E2E data';

test('a regression model is trained, saved and predicts', async ({
  userPage,
}) => {
  const workspace = new WorkspacePage(userPage);
  await workspace.openNew();
  await workspace.selectDataSource(DATA_SOURCE);
  const regression = await workspace.addView('Regression');

  await test.step('train on the server', async () => {
    await workspace.openSettings(regression);
    await workspace.chooseColumns('featureColumns', ['temperature']);
    await workspace.chooseColumns('targetColumn', ['yield_c2']);
    const calculated = userPage.waitForResponse('**/analysis/api/view-update');
    await workspace.submitSettings();
    const response = await calculated;
    expect(response.status()).toBe(200);
    for (const r2 of (await response.json()).scores.test_r2) {
      expect(r2).toBeGreaterThan(0.999);
    }
    await expect(regression).toContainText('mean r2');
    await expect.poll(() => coloredPixels(regression)).toBeGreaterThan(100);
  });

  // A name that is already used would open the overwrite dialog.
  const name = `E2E model ${randomUUID()}`;
  await test.step('save the model', async () => {
    await workspace.saveModel(regression, name);
  });

  await test.step('predict with the saved model', async () => {
    await userPage.goto('/prediction/');
    await userPage.getByRole('link', { name, exact: true }).click();
    await expect(userPage).toHaveURL(/\/prediction\/model\/[0-9a-f-]{36}\/$/);
    await userPage.locator('[name="temperature"]').fill('750');
    await userPage.getByRole('button', { name: 'Predict' }).click();

    const result = userPage.getByText(/^yield_c2: /);
    await expect(result).toBeVisible();
    const value = Number((await result.innerText()).replace('yield_c2:', ''));
    expect(value).toBeCloseTo(7.5, 6);
  });
});

test('a model is saved with the settings in the form, without Submit', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource(DATA_SOURCE);
  const regression = await workspace.addView('Regression');
  await workspace.openSettings(regression);
  await workspace.chooseColumns('featureColumns', ['temperature']);
  await workspace.chooseColumns('targetColumn', ['yield_c2']);
  const name = `E2E model ${randomUUID()}`;
  await workspace.saveModelInSettings(name);
  // The chart shows what was saved.
  await expect(regression).toContainText('mean r2');

  await page.goto('/prediction/');
  await page.getByRole('link', { name, exact: true }).click();
  await page.locator('[name="temperature"]').fill('750');
  await page.getByRole('button', { name: 'Predict' }).click();
  await expect(page.getByText(/^yield_c2: /)).toContainText(/7\.(5|49)/);
});

test('a classification model can be saved again under the same name', async ({
  userPage,
}) => {
  const workspace = new WorkspacePage(userPage);
  await workspace.openNew();
  await workspace.selectDataSource(DATA_SOURCE);
  const classification = await workspace.addView('Classification');

  await workspace.openSettings(classification);
  await workspace.chooseColumns('featureColumns', ['temperature']);
  await workspace.chooseColumns('targetColumn', ['catalyst']);
  const calculated = userPage.waitForResponse('**/analysis/api/view-update');
  await workspace.submitSettings();
  expect((await calculated).status()).toBe(200);

  const name = `E2E model ${randomUUID()}`;
  await workspace.saveModel(classification, name);

  await workspace.openSettings(classification);
  await workspace.dialog.getByRole('button', { name: 'Save model' }).click();
  const top = userPage.locator('.ui.modal.visible').last();
  await top.getByPlaceholder('Enter Model name...').fill(name);
  await top.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(top).toContainText('Do you want to overwrite it?');
  await top.getByRole('button', { name: 'OK' }).click();
  await expect(top).toContainText('The model is stored.');
});
