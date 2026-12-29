import { test as base, expect } from '@playwright/test';

const { E2E_USER, E2E_PASSWORD } = process.env;

// Every test fails on a JavaScript error, a console error or a failed request
// to the app, even when the page still looks right.
export const test = base.extend({
  page: async ({ page, baseURL }, use) => {
    const problems = [];
    page.on('pageerror', (error) =>
      problems.push(`page error: ${error.message}`)
    );
    page.on('console', (message) => {
      if (message.type() !== 'error' || isExternalLoadFailure(message, baseURL))
        return;
      problems.push(`console error: ${message.text()}`);
    });
    page.on('response', (response) => {
      if (response.status() >= 400 && response.url().startsWith(baseURL)) {
        problems.push(`HTTP ${response.status()}: ${response.url()}`);
      }
    });

    await use(page);

    expect(problems, 'errors in the browser').toEqual([]);
  },

  // A page that is logged in through the real login form.
  userPage: async ({ page }, use) => {
    if (!E2E_USER || !E2E_PASSWORD)
      throw new Error('Set E2E_USER and E2E_PASSWORD (see run.sh)');
    await page.goto('/accounts/login/');
    await page.getByPlaceholder('E-mail address').fill(E2E_USER);
    await page.getByPlaceholder('Password').fill(E2E_PASSWORD);
    await page.getByRole('button', { name: 'login' }).click();
    await expect(
      page.getByRole('button', { name: 'Log out' }).first()
    ).toBeVisible();

    await use(page);
  },
});

export { expect };

// A picture or script on another site that does not load is not a fault of
// the app, and the test machine may have no internet access. Failed requests
// to the app itself are still caught by the response check above.
export function isExternalLoadFailure(message, baseURL) {
  const { url } = message.location();
  return (
    message.text().startsWith('Failed to load resource') &&
    !!url &&
    !url.startsWith(baseURL)
  );
}
