import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from './fixtures.js';

// The folder with the compose file that run.sh started.
const e2eDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

// If the app is broken into, a process that is not root can change less
// inside the container and in the folders mounted from the host. The image
// starts as root only to take over these folders, then runs everything
// else, from PID 1 on, as the user app.
test('the app does not run as root', () => {
  const pid1 = execFileSync(
    'docker',
    [
      'compose',
      'exec',
      '-T',
      '-u',
      'app',
      'app',
      'sh',
      '-c',
      "awk '/^Uid:/ {print $2}' /proc/1/status; tr '\\0' '\\n' < /proc/1/environ | grep '^HOME='",
    ],
    { cwd: e2eDir, encoding: 'utf8' }
  )
    .trim()
    .split('\n');
  expect(pid1[0]).not.toBe('0');
  // Libraries keep their caches under HOME, so it must be the app's own.
  expect(pid1[1]).toBe('HOME=/home/app');
});

// The uploaded file goes to private_media, a volume as on the server, so
// this fails if the app's user cannot write there.
test('a data source uploaded on the page is saved and shown', async ({
  userPage: page,
}) => {
  const name = `Upload ${randomUUID().slice(0, 8)}`;
  await page.goto('/datamanagement/datasources-add/');
  await page.locator('#id_name').fill(name);
  await page.locator('#id_file').setInputFiles({
    name: 'upload.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('a,b\n1,2\n3,4\n5,6\n'),
  });
  await page.getByRole('button', { name: 'Save' }).click();

  await page.goto('/datamanagement/');
  await page.getByRole('link', { name, exact: true }).first().click();
  await expect(page.getByText('Showing 1 to 3 of 3 entries')).toBeVisible();
});
