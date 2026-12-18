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
