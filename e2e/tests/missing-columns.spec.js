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

// What the canvases of a view show, with the texts.
const picture = (view) =>
  view
    .locator('canvas')
    .evaluateAll((canvases) => canvases.map((c) => c.toDataURL()).join());

const columns = {
  Scatter: { 'mappings.x': ['temperature'], 'mappings.y': ['yield_c2'] },
  Bar: {
    'mappings.dimension': ['temperature'],
    'mappings.measures': ['yield_c2'],
  },
  HeatMap: {
    xData: ['temperature'],
    yData: ['catalyst'],
    heatVal: ['yield_c2'],
  },
  Pie: { targetColumn: ['catalyst'] },
  Histogram: { targetColumns: ['yield_c2'] },
  Regression: { featureColumns: ['temperature'], targetColumn: ['yield_c2'] },
  MLP: {
    metric: ['True vs Predict'],
    featureColumns: ['temperature'],
    targetColumn: ['yield_c2'],
  },
  Classification: {
    featureColumns: ['temperature', 'yield_c2'],
    targetColumn: ['catalyst'],
  },
};

for (const [name, fields] of Object.entries(columns)) {
  test(`a ${name} chart looks the same after another data source was selected`, async ({
    userPage: page,
  }) => {
    const workspace = new WorkspacePage(page);
    await workspace.openNew();
    await workspace.selectDataSource('E2E data');
    const view = await workspace.addView(name);
    await expect(view.locator('canvas').first()).toBeVisible();
    const sample = await picture(view);
    await workspace.openSettings(view);
    if (name === 'Regression' || name === 'Classification') {
      const method = workspace.dialog.locator('[name="method"]');
      await method.click();
      await method.getByRole('option').first().click();
    }
    for (const [field, chosen] of Object.entries(fields))
      await workspace.chooseColumns(field, chosen);
    await workspace.submitSettings();
    // The chart is complete when two pictures in a row are the same.
    let last = sample;
    await expect(async () => {
      const now = await picture(view);
      const same = now === last && now !== sample;
      last = now;
      expect(same).toBe(true);
    }).toPass({ intervals: [1000], timeout: 30_000 });

    for (let i = 0; i < 2; i += 1) {
      await workspace.selectDataSource('E2E other data');
      await expect.poll(async () => (await picture(view)) === last).toBe(false);
      // Looking at the settings changes nothing.
      await workspace.openSettings(view);
      await workspace.dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(workspace.dialog).toBeHidden();
      await workspace.selectDataSource('E2E data');
      await expect.poll(async () => (await picture(view)) === last).toBe(true);
    }
  });
}

const columnFields = {
  NodeGraph: {
    sourceNodeColumn: ['temperature'],
    targetNodeColumn: ['yield_c2'],
  },
  FeatureEngineering: {
    descriptorColumns: ['temperature'],
    targetColumns: ['yield_c2'],
    firstOrderDescriptors: ['x'],
  },
};
for (const [name, fields] of Object.entries(columnFields)) {
  test(`looking at the settings of a ${name} view keeps them while its columns are missing`, async ({
    userPage: page,
  }) => {
    const workspace = new WorkspacePage(page);
    await workspace.openNew();
    await workspace.selectDataSource('E2E data');
    const view = await workspace.addView(name);
    await workspace.openSettings(view);
    for (const [field, columns] of Object.entries(fields))
      await workspace.chooseColumns(field, columns);
    await workspace.submitSettings();

    const look = async (check) => {
      await workspace.openSettings(view);
      await check();
      await workspace.dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(workspace.dialog).toBeHidden();
    };
    await workspace.selectDataSource('E2E other data');
    await look(async () => {
      await expect(workspace.dialog.locator('.warning.message')).toContainText(
        'The data source has no column "temperature"'
      );
    });
    await workspace.selectDataSource('E2E data');
    await look(async () => {
      await expect(workspace.dialog.locator('.warning.message')).toHaveCount(0);
      for (const [field, [column]] of Object.entries(fields))
        // What is selected, not the options in the list.
        await expect(
          workspace.dialog
            .locator(`[name="${field}"]`)
            .locator('> .label, > .divider.text')
            .first()
        ).toHaveText(column);
    });
  });
}

// The data source has one of the columns, but not the other.
const partlyMissing = {
  'K-Means Clustering': {
    featureColumns: ['temperature'],
    'mappings.x': ['yield_c2'],
    'mappings.y': ['temperature'],
  },
  Histogram: { targetColumns: ['temperature', 'yield_c2'] },
  Scatter: { 'mappings.x': ['temperature'], 'mappings.y': ['yield_c2'] },
  Bar: {
    'mappings.dimension': ['temperature'],
    'mappings.measures': ['yield_c2'],
  },
  Line: { 'mappings.xData': ['temperature'], 'mappings.yData': ['yield_c2'] },
  HeatMap: {
    xData: ['temperature'],
    yData: ['yield_c2'],
    heatVal: ['temperature'],
  },
};
for (const [name, fields] of Object.entries(partlyMissing)) {
  test(`looking at the settings of a ${name} view keeps them while one column is missing`, async ({
    userPage: page,
  }) => {
    const workspace = new WorkspacePage(page);
    await workspace.openNew();
    await workspace.selectDataSource('E2E data');
    const view = await workspace.addView(name);
    await workspace.openSettings(view);
    for (const [field, columns] of Object.entries(fields))
      await workspace.chooseColumns(field, columns);
    await workspace.submitSettings();
    await expect.poll(() => coloredPixels(view)).toBeGreaterThan(100);

    await workspace.selectDataSource('E2E partial data');
    await expect.poll(() => coloredPixels(view)).toBe(0);
    await workspace.openSettings(view);
    await expect(workspace.dialog.locator('.warning.message')).toContainText(
      'The data source has no column "yield_c2"'
    );
    await workspace.dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(workspace.dialog).toBeHidden();

    await workspace.selectDataSource('E2E data');
    await expect.poll(() => coloredPixels(view)).toBeGreaterThan(100);
    await workspace.openSettings(view);
    await expect(workspace.dialog.locator('.warning.message')).toHaveCount(0);
    for (const [field, columns] of Object.entries(fields))
      await expect(
        // A list of columns has a hidden text too.
        workspace.dialog.locator(
          `[name="${field}"] > .label, [name="${field}"]:not(.multiple) > .text`
        )
      ).toHaveText(columns);
  });
}
