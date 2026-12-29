import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

const DATA_SOURCE = 'E2E data';

// The edit pages of data sources, workspaces and models share a widget that
// adds users to the sharing list (the groups part is hidden on most of them). An inline script in each
// template wires it up with the global jQuery. Nothing is saved.
async function addToSharingLists(page) {
  await page.locator('#n-user').fill('someone@example.com');
  await page.locator('#add-users').click();
  await expect(
    page.locator('#s_users option[value="someone@example.com"]')
  ).toHaveCount(1);
}

// The address of the item that a link on a list page points to.
async function itemURL(page, listPath, name) {
  await page.goto(listPath);
  const href = await page
    .getByRole('link', { name, exact: true })
    .first()
    .getAttribute('href');
  expect(href).toBeTruthy();
  return href;
}

test('the data source add page fills the sharing list', async ({
  userPage: page,
}) => {
  await page.goto('/datamanagement/datasources-add/');
  await addToSharingLists(page);
});

test('the data source edit page fills the sharing list', async ({
  userPage: page,
}) => {
  const url = await itemURL(page, '/datamanagement/', DATA_SOURCE);
  await page.goto(`${url}edit/`);
  await addToSharingLists(page);
});

test('the workspace edit page fills the sharing list', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource(DATA_SOURCE);
  const name = `E2E sharing ${randomUUID()}`;
  await workspace.save(name);

  const url = await itemURL(page, '/analysis/', name);
  await page.goto(`${url}edit/`);
  await addToSharingLists(page);
});

test('the model edit page fills the sharing list', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource(DATA_SOURCE);
  const regression = await workspace.addView('Regression');
  await workspace.openSettings(regression);
  await workspace.chooseColumns('featureColumns', ['temperature']);
  await workspace.chooseColumns('targetColumn', ['yield_c2']);
  const calculated = page.waitForResponse('**/analysis/api/view-update');
  await workspace.submitSettings();
  expect((await calculated).status()).toBe(200);
  const name = `E2E sharing ${randomUUID()}`;
  await workspace.saveModel(regression, name);

  const url = await itemURL(page, '/prediction/', name);
  await page.goto(`${url}edit/`);
  await addToSharingLists(page);
});
