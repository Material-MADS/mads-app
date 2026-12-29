import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  // The app image may run emulated (linux/amd64 on Apple silicon), so allow for slow answers.
  timeout: 120_000,
  expect: { timeout: 30_000 },
  forbidOnly: !!process.env.CI,
  // A smoke test that only passes on a second try is a finding, not a pass.
  retries: 0,
  // Tests do not depend on each other, also not within a file.
  fullyParallel: true,
  // The CI runner has four cores. The app runs on the same machine, and
  // locally it may be emulated, so use fewer there.
  workers: process.env.CI ? 4 : 2,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    // Uses the installed Google Chrome, so no browser has to be downloaded.
    channel: 'chrome',
    viewport: { width: 1400, height: 1000 },
    actionTimeout: 30_000,
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8020',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'smoke', testIgnore: 'restart.spec.js' },
    // Restarts the app, so it waits until the other tests are done.
    { name: 'restart', testMatch: 'restart.spec.js', dependencies: ['smoke'] },
  ],
});
