import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures.js';
import { WorkspacePage, coloredPixels } from './workspace-page.js';

const violins = (view) => view.locator('.violinlayer path.violin').count();
const isDrawn = {
  Line: async (view) => (await coloredPixels(view)) > 100,
  PairwiseCorrelation: async (view) => (await coloredPixels(view)) > 1000,
  // An empty chart has one invisible violin.
  'Violin Plot': async (view) =>
    (await violins(view)) > 0 &&
    (await view.locator('.gtitle').textContent()) !== 'Violin Plot',
};
const configure = {
  Line: async (workspace) => {
    await workspace.chooseColumns('mappings.xData', ['temperature']);
    await workspace.chooseColumns('mappings.yData', ['yield_c2']);
  },
  PairwiseCorrelation: (workspace) =>
    workspace.chooseColumns('featureColumns', ['temperature', 'yield_c2']),
  'Violin Plot': async (workspace) => {
    await workspace.chooseColumns('options.numDataAxis', ['yield_c2']);
    await workspace.dialog.locator('[name="options.title"]').fill('Mine');
  },
};

for (const name of Object.keys(configure)) {
  test(`a ${name} chart is back after another data source was selected`, async ({
    userPage: page,
  }) => {
    const workspace = new WorkspacePage(page);
    await workspace.openNew();
    await workspace.selectDataSource('E2E data');
    await workspace.addView(name);
    const view = workspace.views.first();
    await workspace.openSettings(view);
    await configure[name](workspace);
    await workspace.submitSettings();
    const drawn = () => isDrawn[name](view);
    await expect.poll(drawn).toBe(true);

    await workspace.selectDataSource('E2E other data');
    await expect.poll(drawn).toBe(false);

    // Looking at the settings changes nothing.
    await workspace.openSettings(view);
    await workspace.dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(workspace.dialog).toBeHidden();
    await workspace.selectDataSource('E2E data');
    await expect.poll(drawn).toBe(true);

    // A copy that was made meanwhile gets its chart too.
    await workspace.selectDataSource('E2E other data');
    await expect.poll(drawn).toBe(false);
    await view.locator('button:has(i.copy)').click();
    await expect(workspace.views).toHaveCount(2);
    const copy = workspace.views.last();
    await workspace.selectDataSource('E2E data');
    await expect.poll(() => isDrawn[name](copy)).toBe(true);
    await copy.locator('button:has(i.remove)').click();
    await expect(workspace.views).toHaveCount(1);
    await expect.poll(drawn).toBe(true);

    // Also after the workspace was saved with the other data source.
    await workspace.selectDataSource('E2E other data');
    await expect.poll(drawn).toBe(false);
    await workspace.save(`E2E ${randomUUID()}`);
    await page.reload();
    await expect(view).toBeVisible();
    await expect.poll(drawn).toBe(false);
    await workspace.selectDataSource('E2E data');
    await expect.poll(drawn).toBe(true);
  });
}
