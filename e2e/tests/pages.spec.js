import { test, expect } from './fixtures.js';

test('the main pages open after login', async ({ userPage: page }) => {
  for (const [path, heading] of [
    ['/datamanagement/', 'Data Management'],
    ['/analysis/', 'Analysis'],
    ['/prediction/', 'Prediction'],
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
  }
});

test('the data management page lists the data source', async ({ userPage: page }) => {
  await page.goto('/datamanagement/');
  await expect(page.getByText('E2E data').first()).toBeVisible();
});

// The page builds its table with DataTables and its column filter with
// Semantic UI, both from an inline script that uses the global jQuery.
test('the data source page shows the rows and filters the columns', async ({ userPage: page }) => {
  await page.goto('/datamanagement/');
  await page.getByRole('link', { name: 'E2E data', exact: true }).first().click();
  await expect(page.getByText('Showing 1 to 10 of 20 entries')).toBeVisible();
  const column = page.getByRole('columnheader', { name: 'yield_c2' });
  await expect(column).toBeVisible();

  await page.getByText('Clear Selection').click();
  await expect(column).toBeHidden();
  await page.getByText('Select All').click();
  await expect(column).toBeVisible();
});
