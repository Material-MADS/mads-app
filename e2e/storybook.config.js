import { defineConfig, devices } from '@playwright/test';

const port = process.env.STORYBOOK_PORT ?? 9002;

// Opens every story of the built Storybook ("pnpm build-storybook").
export default defineConfig({
  testDir: './storybook',
  forbidOnly: !!process.env.CI,
  retries: 0,
  fullyParallel: true,
  workers: 4,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    ...devices['Desktop Chrome'],
    channel: 'chrome',
    baseURL: `http://localhost:${port}`,
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: `python3 -m http.server ${port} --bind 127.0.0.1 --directory ../storybook-static`,
    port,
  },
});
