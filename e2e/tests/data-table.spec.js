import { test, expect } from './fixtures.js';

test('the table of a data source makes only the rows it shows and is measured once', async ({
  userPage: page,
}) => {
  await page.goto('/datamanagement/');
  await page.getByRole('link', { name: 'E2E data', exact: true }).click();
  const headers = page.locator('#example thead th');
  const rows = page.locator('#example tbody tr');
  await expect(headers).toHaveText([
    'index',
    'temperature',
    'yield_c2',
    'catalyst',
  ]);
  await expect(rows).toHaveCount(10);

  // The file has 20 rows. Making all of them is slow for a large file.
  const madeRows = () =>
    page.evaluate(
      () =>
        window
          .$('#example')
          .DataTable()
          .rows()
          .nodes()
          .toArray()
          .filter(Boolean).length
    );
  expect(await madeRows()).toBe(10);

  // Measuring the table again for every column takes many seconds when there
  // are hundreds.
  await page.evaluate(() => {
    window.measured = 0;
    window.$('#example').on('column-sizing.dt', () => (window.measured += 1));
  });
  await page.locator('#clearButton').click();
  await expect(headers).toHaveText(['index']);
  expect(await page.evaluate(() => window.measured)).toBe(1);

  // A page that is made while columns are hidden, and the columns after that
  await page.locator('.paginate_button', { hasText: '2' }).click();
  await expect(rows.first().locator('td')).toHaveText(['10']);
  await page.locator('#selectAllButton').click();
  await expect(headers).toHaveCount(4);
  await expect(rows.first().locator('td')).toHaveText(['10', '800', '10', 'A']);
});
