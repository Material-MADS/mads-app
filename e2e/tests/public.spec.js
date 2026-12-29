import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures.js';
import { WorkspacePage, coloredPixels } from './workspace-page.js';

// What seed.py puts in "E2E public data": the same 20 rows as "E2E data".
const PUBLIC_DATA_SOURCE = 'E2E public data';

// Calculations need a login, but saved views keep their results, so anonymous
// visitors still see public workspaces (design/access-control.md).
test('an anonymous visitor sees the saved chart of a public workspace', async ({
  userPage,
  browser,
  baseURL,
}) => {
  const workspace = new WorkspacePage(userPage);
  const name = `E2E public ${randomUUID()}`;

  const id =
    await test.step('the owner saves a histogram and makes it public', async () => {
      await workspace.openNew();
      await workspace.selectDataSource(PUBLIC_DATA_SOURCE);
      const histogram = await workspace.addView('Histogram');
      await workspace.openSettings(histogram);
      await workspace.chooseColumns('targetColumns', ['temperature']);
      await workspace.submitSettings();
      await expect.poll(() => coloredPixels(histogram)).toBeGreaterThan(1000);
      await workspace.save(name);
      await expect(userPage).toHaveURL(
        /\/analysis\/workspace\/[0-9a-f-]{36}\/$/
      );
      const workspaceId = userPage
        .url()
        .match(/workspace\/([0-9a-f-]{36})\//)[1];

      const csrf = (await userPage.context().cookies()).find(
        (c) => c.name === 'csrftoken'
      ).value;
      const response = await userPage.request.patch(
        `/analysis/api/workspaces/${workspaceId}/`,
        {
          data: { accessibility: 'pub' },
          headers: { 'X-CSRFToken': csrf, Referer: baseURL },
        }
      );
      expect(response.status()).toBe(200);
      return workspaceId;
    });

  // A separate browser context, so nothing of the owner's login is shared.
  const context = await browser.newContext({ baseURL });
  const visitor = await context.newPage();
  const problems = [];
  const calculations = [];
  visitor.on('pageerror', (error) =>
    problems.push(`page error: ${error.message}`)
  );
  visitor.on('response', (response) => {
    if (response.status() >= 400 && response.url().startsWith(baseURL)) {
      problems.push(`HTTP ${response.status()}: ${response.url()}`);
    }
  });
  visitor.on('request', (request) => {
    if (request.url().includes('/analysis/api/view-update'))
      calculations.push(request.url());
  });

  await test.step('the visitor sees the chart without calculating', async () => {
    const loaded = visitor.waitForResponse(
      '**/datamanagement/datasources/*/content'
    );
    await visitor.goto(`/analysis/workspace/${id}/`);
    await (await loaded).finished();
    const views = visitor.locator('.view-container');
    await expect(views).toHaveCount(1);
    await expect.poll(() => coloredPixels(views)).toBeGreaterThan(1000);
    expect(calculations).toEqual([]);
  });

  await test.step('a new analysis asks the visitor to log in', async () => {
    await visitor.goto('/analysis/workspace-new/');
    await expect(visitor).toHaveURL(/\/accounts\/login\//);
  });

  await context.close();
  expect(problems, "errors in the visitor's browser").toEqual([]);
});
