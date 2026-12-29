import { test, expect } from './fixtures.js';

test('the main pages open after login', async ({ userPage: page }) => {
  for (const [path, heading] of [
    ['/datamanagement/', 'Data Management'],
    ['/analysis/', 'Analysis'],
    ['/prediction/', 'Prediction'],
  ]) {
    await page.goto(path);
    await expect(
      page.getByRole('heading', { name: heading, exact: true })
    ).toBeVisible();
  }
});

// Logging out is a POST form (Django 5 refuses GET) that returns to the page.
test('logging out returns to the page as a visitor', async ({
  userPage: page,
}) => {
  await page.goto('/analysis/');
  await page.getByRole('button', { name: 'Log out' }).first().click();
  await expect(page).toHaveURL(/\/analysis\/$/);
  await expect(
    page.getByRole('link', { name: 'Log in' }).first()
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Log out' })).toHaveCount(0);
});

test('the data management page lists the data source', async ({
  userPage: page,
}) => {
  await page.goto('/datamanagement/');
  await expect(page.getByText('E2E data').first()).toBeVisible();
});

// The page builds its table with DataTables and its column filter with
// Semantic UI, both from an inline script that uses the global jQuery.
test('the data source page shows the rows and filters the columns', async ({
  userPage: page,
}) => {
  await page.goto('/datamanagement/');
  await page
    .getByRole('link', { name: 'E2E data', exact: true })
    .first()
    .click();
  await expect(page.getByText('Showing 1 to 10 of 20 entries')).toBeVisible();
  const column = page.getByRole('columnheader', { name: 'yield_c2' });
  await expect(column).toBeVisible();

  await page.getByText('Clear Selection').click();
  await expect(column).toBeHidden();
  await page.getByText('Select All').click();
  await expect(column).toBeVisible();
});

test('the More page links to the licenses of the third-party software', async ({
  userPage,
}) => {
  await userPage.goto('/more/');
  const link = userPage.getByRole('link', {
    name: 'Licenses of the third-party software',
  });
  const response = await userPage.request.get(await link.getAttribute('href'));

  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe(
    'text/plain; charset="utf-8"'
  );
  const text = await response.text();
  // An npm package, and code that Vite cannot know about.
  expect(text).toMatch(/^## react - .*\(MIT\)$/m);
  expect(text).toMatch(/^## 3dmol - .*\(BSD-3-Clause\)$/m);
  expect(text).toContain('## Font Awesome Free');
  // The licenses of the app's own code and of what it distributes fit together.
  expect(text).not.toContain('GNU GENERAL PUBLIC LICENSE');
});
