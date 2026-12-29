import { test, expect, isExternalLoadFailure } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

// What seed.py puts in "E2E data".
const DATA_SOURCE = 'E2E data';

// Every view type loads its own libraries (plotly, bokeh, 3Dmol, three,
// tfjs...), so a change to the frontend build can break one view and not the
// others. Add each view the "Add View" dialog offers and open its settings:
// the fixture fails the test on any JavaScript or console error. This is by
// far the longest check, so it is split into parts that run side by side.
const PARTS = 4;

for (let part = 1; part <= PARTS; part += 1) {
  test(`every view type can be added and configured (${part}/${PARTS})`, async ({
    userPage: page,
    baseURL,
  }) => {
    test.setTimeout(10 * 60 * 1000);
    const workspace = new WorkspacePage(page);
    await workspace.openNew();
    await workspace.selectDataSource(DATA_SOURCE);

    const names = await test.step('list the view types', async () => {
      await page.getByRole('button', { name: 'Add View' }).click();
      await workspace.dialog.getByRole('combobox').click();
      // Category headings are disabled entries in the same list.
      const options = await workspace.dialog
        .getByRole('option', { disabled: false })
        .allInnerTexts();
      // Close the open list first: it covers the buttons.
      await workspace.dialog.locator('.header').first().click();
      await workspace.dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(workspace.dialog).toBeHidden();
      return options.map((name) => name.trim()).filter(Boolean);
    });
    // The dialog offers 38 view types to an ordinary user; a sudden drop means
    // the catalog failed to load.
    expect(names.length).toBeGreaterThan(30);

    // Name the view in each error, so a failure says which view broke.
    let current = '';
    const problems = [];
    page.on('pageerror', (error) =>
      problems.push(`${current}: page error: ${error.message}`)
    );
    page.on('console', (message) => {
      if (message.type() !== 'error' || isExternalLoadFailure(message, baseURL))
        return;
      problems.push(`${current}: console error: ${message.text()}`);
    });

    for (const name of names.filter((_, i) => i % PARTS === part - 1)) {
      current = name;
      await test.step(name, async () => {
        const view = await workspace.addView(name);
        // Views still under development show a notice first.
        const notice = workspace.dialog.getByRole('button', {
          name: 'Dismiss',
        });
        if (await notice.isVisible({ timeout: 2000 }).catch(() => false))
          await notice.click();
        await expect(workspace.dialog).toBeHidden();
        // A few views (Periodic Table) have no settings.
        if (await view.locator('button:has(i.configure)').isVisible()) {
          await workspace.openSettings(view);
          await workspace.dialog
            .getByRole('button', { name: 'Cancel' })
            .click();
          await expect(workspace.dialog).toBeHidden();
        }
      });
    }

    expect(problems, 'errors while adding views').toEqual([]);
  });
}

test('the sidebar menu opens on a narrow screen', async ({
  userPage: page,
}) => {
  await page.setViewportSize({ width: 600, height: 900 });
  await page.goto('/datamanagement/');
  await page.locator('.toc.item').first().click();
  await expect(page.locator('.ui.sidebar.visible')).toBeVisible();
});
