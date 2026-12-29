import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from './fixtures.js';

// The folder with the compose file that run.sh started.
const e2eDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

function compose(...args) {
  return execFileSync('docker', ['compose', ...args], {
    cwd: e2eDir,
    encoding: 'utf8',
  });
}

// Root leaves files in the app's folders when the server rolls back to an
// image that ran as root, or when an administrator restores a backup with
// docker compose exec. The next start must take them over, or the copy of
// the static files fails and the app does not start.
// This restarts the app, so the config runs it after all other tests.
test('the app takes over files that root left in its folders', async ({
  userPage: page,
}) => {
  test.setTimeout(900_000);
  compose(
    'exec',
    '-T',
    '-u',
    'root',
    'app',
    'sh',
    '-c',
    [
      'mkdir -p private_media/left-by-root',
      'touch private_media/left-by-root/data.csv',
      'f=$(cd staticfiles-build && find . -type f | head -n 1)',
      'touch "staticfiles/$f"',
      'chown -R root:root private_media/left-by-root "staticfiles/$f"',
    ].join(' && ')
  );

  compose('restart', 'app');
  compose('up', '--detach', '--wait', '--no-recreate', 'app');

  // Throws if the app's user cannot write there.
  compose(
    'exec',
    '-T',
    '-u',
    'app',
    'app',
    'touch',
    'private_media/left-by-root/data.csv'
  );
  await page.goto('/datamanagement/');
  await expect(
    page.getByRole('heading', { name: 'Data Management', exact: true })
  ).toBeVisible();
});
