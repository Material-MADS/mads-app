import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const index = new URL('../../storybook-static/index.json', import.meta.url);
const stories = Object.values(JSON.parse(readFileSync(index, 'utf8')).entries);

// What some of the stories must show: a chart that stays empty is no error.
const CONTENT = {
  'catalystgene--table': (root) =>
    expect(root.locator('.slick-row')).toHaveCount(3),
  'imageview--with-small-base-64-image-data': (root) =>
    expect(root.getByText('Cute Image')).toBeVisible(),
  'networkanalysis--with-small-data': (root) =>
    expect(root.locator('svg circle')).toHaveCount(5),
  'parcoord--with-simple-data': (root) =>
    expect(root.locator('svg .dimension')).toHaveCount(4),
  'table--with-data': (root) =>
    expect(root.locator('.slick-row').first()).toBeVisible(),
  'tensorflow--web-cam-object-detection': (root) =>
    expect(root.getByText('Mode: WebCam Object Detection')).toBeVisible(),
  'violin-plot--multiple-violins': (root) =>
    expect(root.locator('svg path.violin')).toHaveCount(4),
};

test('the stories that are checked below exist', () => {
  expect(stories.map(({ id }) => id)).toEqual(
    expect.arrayContaining(Object.keys(CONTENT))
  );
});

for (const { id, title, name } of stories) {
  test(`${title}: ${name}`, async ({ page, baseURL }) => {
    const errors = [];
    page.on('pageerror', (error) => {
      // It loads its model from another site, see below.
      if (title === 'TensorFlow' && error.message === 'Failed to fetch') return;
      errors.push(error.message);
    });
    // The tests must not depend on other sites.
    await page.route(
      (url) => url.origin !== baseURL,
      (route) => route.abort()
    );
    await page.goto(`/iframe.html?id=${id}&viewMode=story`);
    // Storybook sets this class when the story was drawn, or another one when
    // it failed.
    await expect(page.locator('body')).toHaveClass(
      /sb-show-(main|errordisplay|nopreview)/
    );
    // The charts are drawn after that.
    await page.waitForTimeout(1000);
    if (await page.locator('body.sb-show-errordisplay').count())
      errors.push(await page.locator('#error-message').innerText());
    expect(errors).toEqual([]);
    await expect(page.locator('body')).toHaveClass(/sb-show-main/);
    const root = page.locator('#storybook-root');
    await expect(root.locator('> *').first()).toBeAttached();
    await CONTENT[id]?.(root);
  });
}
