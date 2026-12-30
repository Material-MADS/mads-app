import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from './fixtures.js';
import { WorkspacePage, coloredPixels } from './workspace-page.js';

// The folder with the compose file that run.sh started.
const e2eDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// What seed.py puts in "E2E data": 20 rows, temperature 700, 710, ... 890.
const DATA_SOURCE = 'E2E data';

test('a table shows the rows of the data source', async ({ userPage }) => {
  const workspace = new WorkspacePage(userPage);
  await workspace.openNew();
  await workspace.selectDataSource(DATA_SOURCE);
  const table = await workspace.addView('Table');

  await workspace.openSettings(table);
  await workspace.chooseColumns('columns', ['temperature', 'yield_c2']);
  await workspace.submitSettings();

  await expect(table).toContainText('temperature');
  await expect(table).toContainText('700');
});

test('a histogram is calculated on the server, saved and restored', async ({
  userPage,
}) => {
  const workspace = new WorkspacePage(userPage);
  await workspace.openNew();
  await workspace.selectDataSource(DATA_SOURCE);
  const histogram = await workspace.addView('Histogram');
  expect(await coloredPixels(histogram)).toBe(0);

  await test.step('configure and calculate', async () => {
    await workspace.openSettings(histogram);
    await workspace.chooseColumns('targetColumns', ['temperature']);
    await workspace.dialog.locator('[name="bins"]').fill('4');
    const calculated = userPage.waitForResponse('**/analysis/api/view-update');
    await workspace.submitSettings();
    const response = await calculated;
    expect(response.status()).toBe(200);
    expect((await response.json()).data[0].hist).toEqual([5, 5, 5, 5]);
    await expect.poll(() => coloredPixels(histogram)).toBeGreaterThan(1000);
  });

  // A name that is already used would open the overwrite dialog.
  const name = `E2E ${randomUUID()}`;
  await test.step('save', async () => {
    await workspace.save(name);
    await expect(userPage).toHaveURL(/\/analysis\/workspace\/[0-9a-f-]{36}\/$/);
  });

  await test.step('open it again from the list', async () => {
    await userPage.goto('/analysis/');
    const compared = userPage.waitForResponse(
      '**/datamanagement/datasources/*/content'
    );
    await userPage.getByRole('link', { name }).first().click();
    await (await compared).finished();
    await expect(workspace.views).toHaveCount(1);
    await expect
      .poll(() => coloredPixels(workspace.views))
      .toBeGreaterThan(1000);
    // No "Data source changed" message: the saved data still matches.
    await expect(workspace.dialog).toBeHidden();

    await workspace.openSettings(workspace.views);
    await expect(workspace.dialog.locator('[name="bins"]')).toHaveValue('4');
    await expect(
      workspace.dialog.locator('[name="targetColumns"] a.label')
    ).toHaveText('temperature');
  });
});

test('leaving a workspace with changes that are not saved asks first', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  const setting = page.getByRole('button', { name: 'Setting', exact: true });
  // Stays on the page when "stay", and leaves it otherwise.
  let stay = true;
  let questions = 0;
  page.on('dialog', async (dialog) => {
    expect(dialog.type()).toBe('beforeunload');
    questions += 1;
    if (stay) await dialog.dismiss();
    else await dialog.accept();
  });

  await workspace.openNew();
  await workspace.selectDataSource(DATA_SOURCE);
  await workspace.addView('Table');
  await workspace.save(`E2E ${randomUUID()}`);
  const url = page.url();

  await test.step('no question after saving, and Cancel leads back', async () => {
    await setting.click();
    await expect(page).toHaveURL(`${url}edit/`);
    await page.getByRole('link', { name: 'Cancel' }).click();
    await expect(page).toHaveURL(url);
    await expect(workspace.views).toHaveCount(1);
    expect(questions).toBe(0);
  });

  await test.step('a question when a view was added', async () => {
    await workspace.addView('Scatter');
    await setting.click();
    await expect.poll(() => questions).toBe(1);
    await expect(page).toHaveURL(url);
    await expect(workspace.views).toHaveCount(2);
  });

  await test.step('leaving anyway', async () => {
    stay = false;
    await setting.click();
    await expect(page).toHaveURL(`${url}edit/`);
    expect(questions).toBe(2);
  });
});

// Workspaces saved before the views could be moved, and views that were
// never moved, have no position ("rgl"). Such a workspace once opened as an
// empty page: sorting the views by position read rgl.y of undefined.
test('a workspace whose views have no saved position opens', async ({
  userPage,
}) => {
  const workspace = new WorkspacePage(userPage);
  const errors = [];
  userPage.on('pageerror', (error) => errors.push(error.message));
  await workspace.openNew();
  await workspace.selectDataSource(DATA_SOURCE);
  await workspace.addView('Table');
  await workspace.addView('Table');
  const name = `E2E ${randomUUID()}`;
  await workspace.save(name);
  const url = userPage.url();

  execFileSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      '-u',
      'app',
      'app',
      'python',
      'manage.py',
      'shell',
      '-c',
      [
        'from analysis.models import Workspace',
        `w = Workspace.objects.get(name=${JSON.stringify(name)})`,
        'views = w.contents["views"]',
        'assert len(views) == 2, views',
        '[v.pop("rgl", None) for v in views]',
        'w.save()',
      ].join('\n'),
    ],
    { cwd: e2eDir }
  );

  await userPage.goto(url);
  await expect(workspace.views).toHaveCount(2);
  await expect(
    userPage.getByRole('button', { name: 'Add View' })
  ).toBeVisible();
  expect(errors).toEqual([]);
});
