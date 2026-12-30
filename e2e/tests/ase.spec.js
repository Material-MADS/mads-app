import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';

import { test, expect } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

const xyz = (atoms) =>
  Buffer.from(
    [atoms.length, '', ...atoms.map((a, i) => `${a} ${i} 0 0`)].join('\n') +
      '\n'
  );

const openStructure = async (workspace, view, name, atoms) => {
  await workspace.openSettings(view);
  await workspace.dialog
    .locator('input[type=file]')
    .setInputFiles({ name, mimeType: 'text/plain', buffer: xyz(atoms) });
  await expect(workspace.dialog).toContainText(name);
  const calculated = workspace.page.waitForResponse(
    '**/analysis/api/view-update'
  );
  await workspace.submitSettings();
  expect((await calculated).status()).toBe(200);
};

// The name of the file and the elements in it
const download = async (view, name) => {
  await view.getByText('File ▾').click();
  await view.getByText('Download : Ctrl + S').click();
  await view.getByPlaceholder('example').fill(name);
  await view.getByPlaceholder('traj').fill('xyz');
  const started = view.page().waitForEvent('download', { timeout: 10_000 });
  await view.getByRole('button', { name: 'Download', exact: true }).click();
  const file = await started;
  const lines = (await readFile(await file.path(), 'utf8')).trim().split('\n');
  return [
    file.suggestedFilename(),
    lines
      .slice(2)
      .map((l) => l[0])
      .join(''),
  ];
};

// The file used to replace the data of the first view of the workspace.
test('an ASE view downloads its structure and changes no view', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  for (const [name, atoms] of [
    ['water.xyz', ['O', 'H', 'H']],
    ['gas.xyz', ['C', 'O']],
  ]) {
    const view = await workspace.addView('Atomic Structure Editor');
    const notice = workspace.dialog.getByRole('button', { name: 'Dismiss' });
    if (await notice.isVisible()) await notice.click();
    await openStructure(workspace, view, name, atoms);
  }
  const [first, second] = [workspace.views.nth(0), workspace.views.nth(1)];
  expect(await download(second, 'a')).toEqual(['a.xyz', 'CO']);
  expect(await download(first, 'b')).toEqual(['b.xyz', 'OHH']);

  await workspace.save(`E2E ASE ${randomUUID()}`);
  await page.reload();
  await expect(workspace.views).toHaveCount(2);
  await expect(workspace.dialog).toBeHidden();
  expect(await download(first, 'c')).toEqual(['c.xyz', 'OHH']);
  expect(await download(second, 'd')).toEqual(['d.xyz', 'CO']);
});
