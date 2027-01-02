import { expect } from './fixtures.js';

/** The workspace editor, where charts ("views") are added and configured. */
export class WorkspacePage {
  constructor(page) {
    this.page = page;
    this.dialog = page.locator('.ui.modal.visible');
    this.views = page.locator('.view-container');
  }

  async openNew() {
    await this.page.goto('/analysis/workspace-new/');
    await expect(
      this.page.getByRole('button', { name: 'Add View' })
    ).toBeVisible();
  }

  async selectDataSource(name) {
    const loaded = this.page.waitForResponse(
      '**/datamanagement/datasources/*/content'
    );
    await this.page.locator('#dataSourceSelector').click();
    await this.page.getByRole('option', { name, exact: true }).click();
    expect((await loaded).status()).toBe(200);
  }

  async addView(name) {
    const before = await this.views.count();
    await this.page.getByRole('button', { name: 'Add View' }).click();
    await this.dialog.getByRole('combobox').click();
    await this.dialog.getByRole('option', { name, exact: true }).click();
    await this.dialog.getByRole('button', { name: 'Ok' }).click();
    await expect(this.views).toHaveCount(before + 1);
    return this.views.last();
  }

  async openSettings(view) {
    await view.locator('button:has(i.configure)').click();
    await expect(
      this.dialog.getByRole('button', { name: 'Submit' })
    ).toBeVisible();
  }

  async chooseColumns(field, columns) {
    const dropdown = this.dialog.locator(`[name="${field}"]`);
    await dropdown.click();
    for (const column of columns) {
      await dropdown.getByRole('option', { name: column, exact: true }).click();
    }
    // Not with Escape: a list for one value is closed by now, so that would close
    // the dialog.
    await this.dialog.locator('.header').first().click();
    await expect(dropdown.getByRole('listbox')).toBeHidden();
  }

  async submitSettings() {
    await this.dialog.getByRole('button', { name: 'Submit' }).click();
    await expect(this.dialog).toBeHidden();
  }

  /** Save the model of a machine learning view, from its settings dialog. */
  async saveModel(view, name) {
    await this.openSettings(view);
    await this.saveModelInSettings(name);
  }

  /** The same, when the settings dialog is open already. It is closed then. */
  async saveModelInSettings(name) {
    await this.dialog.getByRole('button', { name: 'Save model' }).click();
    // The name dialog opens on top of the settings dialog.
    const nameDialog = this.page.locator('.ui.modal.visible').last();
    await nameDialog.getByPlaceholder('Enter Model name...').fill(name);
    const saved = this.page.waitForResponse(
      '**/prediction/api/models/create_with_param/'
    );
    await nameDialog.getByRole('button', { name: 'Save', exact: true }).click();
    expect((await saved).status()).toBe(200);
    const info = this.page.locator('.ui.modal.visible').last();
    await expect(info).toContainText('The model is stored.');
    await info.getByRole('button', { name: 'Dismiss' }).click();
    await this.dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(this.dialog).toBeHidden();
  }

  async save(name) {
    await this.page.getByRole('button', { name: 'Save' }).click();
    await this.dialog.getByPlaceholder('Enter workspace name...').fill(name);
    await this.dialog.getByRole('button', { name: 'Save' }).click();
    await expect(this.dialog).toContainText('The workspace is stored.');
    await this.dialog.getByRole('button', { name: 'Dismiss' }).click();
  }
}

/**
 * Count the colored pixels of a canvas chart. Axes, grid and labels are gray,
 * so an empty chart has none.
 */
export const coloredPixels = (view) =>
  view.locator('canvas').evaluateAll((canvases) =>
    canvases.reduce((sum, canvas) => {
      if (!canvas.width || !canvas.height) return sum;
      const { data } = canvas
        .getContext('2d')
        .getImageData(0, 0, canvas.width, canvas.height);
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        const rgb = [data[i], data[i + 1], data[i + 2]];
        if (data[i + 3] > 0 && Math.max(...rgb) - Math.min(...rgb) > 40)
          count += 1;
      }
      return sum + count;
    }, 0)
  );
