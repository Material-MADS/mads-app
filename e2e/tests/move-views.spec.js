import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures.js';
import { WorkspacePage } from './workspace-page.js';

test('views can be dragged to another place', async ({ userPage: page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  for (const name of ['Scatter', 'Bar', 'Table']) await workspace.addView(name);

  // The IDs of the views, in the order in which one reads them
  const order = () =>
    page.locator('.view-container').evaluateAll((views) =>
      views
        .map((view) => {
          const { x, y } = view.getBoundingClientRect();
          return { id: view.closest('[id]').id, x, y };
        })
        .sort((a, b) => (Math.abs(a.y - b.y) > 20 ? a.y - b.y : a.x - b.x))
        .map(({ id }) => id)
        .join(' ')
    );
  const overlaps = () =>
    page.locator('.view-container').evaluateAll((views) => {
      const boxes = views.map((view) => view.getBoundingClientRect());
      return boxes.flatMap((a, i) =>
        boxes
          .slice(i + 1)
          .filter(
            (b) =>
              a.left < b.right &&
              b.left < a.right &&
              a.top < b.bottom &&
              b.top < a.bottom
          )
      ).length;
    });
  const mobility = page.getByRole('button', { name: 'Enable Mobility' });
  const handle = (id) => page.locator(`[id="${id}"] .the-drag-handle`).first();

  await expect.poll(order).toBe('1 2 3');
  // Where the buttons of a view are, from its left edge
  const buttons = () =>
    page.locator('[id="1"] .view-container').evaluate((view) =>
      [...view.querySelectorAll(':scope > button')].map((button) => ({
        icon: button.querySelector('i').className,
        x: Math.round(
          button.getBoundingClientRect().x - view.getBoundingClientRect().x
        ),
      }))
    );
  const buttonsBefore = await buttons();
  expect(buttonsBefore).toHaveLength(3);
  // Nothing jumps when the views become movable, also when all are in one row,
  // where small differences add up. "Farthest" is how many pixels
  // any view is away from its place, in any frame of the first second.
  const viewport = page.viewportSize();
  await page.setViewportSize({ width: 1920, height: 1000 });
  const farthest = await page.evaluate(async () => {
    const places = () =>
      Object.fromEntries(
        [...document.querySelectorAll('.view-container')].map((view) => {
          const { x, y } = view.getBoundingClientRect();
          return [view.closest('[id]').id, [x, y]];
        })
      );
    const before = places();
    [...document.querySelectorAll('button')]
      .find((button) => button.textContent === 'Enable Mobility')
      .click();
    let result = 0;
    for (const start = performance.now(); performance.now() - start < 1000;) {
      await new Promise(requestAnimationFrame);
      const now = places();
      for (const [id, [x, y]] of Object.entries(before)) {
        const [nowX, nowY] = now[id] ?? [Infinity, Infinity];
        result = Math.max(result, Math.abs(nowX - x), Math.abs(nowY - y));
      }
    }
    return result;
  });
  expect(farthest).toBeLessThan(5);
  // The handle comes last, so that no other button moves.
  const buttonsAfter = await buttons();
  expect(buttonsAfter.slice(0, 3)).toEqual(buttonsBefore);
  expect(buttonsAfter[3].icon).toContain('arrows alternate');
  await page.setViewportSize(viewport);
  // The views are placed again a moment after the window has changed.
  await page.waitForTimeout(1000);
  await expect(handle(1)).toBeVisible();
  await expect.poll(overlaps).toBe(0);
  await expect.poll(order).toBe('1 2 3');

  // Onto the place of the first view. "hover" waits until the views stand still.
  const drag = async (locator, dx, dy) => {
    await locator.hover();
    const { x, y, width, height } = await locator.boundingBox();
    const from = [x + width / 2, y + height / 2];
    await page.mouse.down();
    await page.mouse.move(from[0] + dx, from[1] + dy, { steps: 15 });
    await page.mouse.up();
  };
  const left = async (id) => (await handle(id).boundingBox()).x;
  await handle(1).hover();
  await drag(handle(2), (await left(1)) - (await left(2)) - 20, 0);
  await expect.poll(order).toBe('2 1 3');
  await expect.poll(overlaps).toBe(0);

  // Making the second view wider moves the first one, not the second.
  const width = () =>
    page
      .locator('[id="2"] .view-container')
      .evaluate((view) => view.offsetWidth);
  const before = await width();
  const place = async () => {
    const { x, y } = await handle(2).boundingBox();
    return [Math.round(x), Math.round(y)];
  };
  await handle(2).hover();
  const placeBefore = await place();
  await drag(page.locator('[id="2"] > .react-resizable-handle'), 260, 0);
  await expect.poll(width).toBeGreaterThan(before + 100);
  await expect.poll(place).toEqual(placeBefore);
  await expect.poll(overlaps).toBe(0);
  await expect.poll(order).toBe('2 1 3');

  // The charts do not react to the mouse while a view is resized or dragged.
  await page.evaluate(() => {
    window.reactions = 0;
    document.addEventListener(
      'mousemove',
      ({ target }) => {
        if (target.closest?.('.view-container')) window.reactions += 1;
      },
      true
    );
  });
  const reactions = async (locator, dx, dy) => {
    await locator.hover();
    const { x, y, width, height } = await locator.boundingBox();
    const [startX, startY] = [x + width / 2, y + height / 2];
    await page.evaluate(() => (window.reactions = 0));
    await page.mouse.down();
    await page.mouse.move(startX + dx, startY + dy, { steps: 20 });
    const count = await page.evaluate(() => window.reactions);
    // Back to the start, so that nothing changes
    await page.mouse.move(startX, startY, { steps: 5 });
    await page.mouse.up();
    return count;
  };
  // Plotly has a rule like this one.
  await page.addStyleTag({
    content: '.view-container canvas { pointer-events: all; }',
  });
  const resizeHandle = page.locator('[id="2"] > .react-resizable-handle');
  expect(await reactions(resizeHandle, 300, -100)).toBe(0);
  expect(await reactions(handle(2), 300, 100)).toBe(0);
  await expect.poll(order).toBe('2 1 3');
  // Afterwards they do again.
  await expect(page.locator('[id="2"] .view-container')).toHaveCSS(
    'pointer-events',
    'auto'
  );

  // A copy that is made meanwhile stays next to its original.
  await page.locator('[id="2"] button:has(i.copy)').click();
  await expect(handle(4)).toBeVisible();
  await expect.poll(order).toBe('2 4 1 3');
  await expect.poll(overlaps).toBe(0);
  await page.locator('[id="4"] button:has(i.remove)').click();
  await expect.poll(order).toBe('2 1 3');

  await mobility.click();
  await expect(handle(1)).toBeHidden();
  await expect.poll(order).toBe('2 1 3');

  // A copy stays next to its original, also after the workspace is opened again
  // and in a window where the views do not fit at their old positions.
  await page.locator('[id="1"] button:has(i.copy)').click();
  await expect.poll(order).toBe('2 1 4 3');
  await workspace.save(`E2E ${randomUUID()}`);
  await page.reload();
  await expect(workspace.views).toHaveCount(4);
  await expect.poll(order).toBe('2 1 4 3');
  await mobility.click();
  await expect(handle(4)).toBeVisible();
  await expect.poll(overlaps).toBe(0);
  await expect.poll(order).toBe('2 1 4 3');
  await page.setViewportSize({ width: 850, height: 1000 });
  // Nothing covers another view before the grid gets narrower, so give it time.
  await page.waitForTimeout(1000);
  await expect.poll(overlaps).toBe(0);
  await expect.poll(order).toBe('2 1 4 3');
});

test('resizing a view over a table does not select its text', async ({
  userPage: page,
}) => {
  await page.setViewportSize({ width: 1000, height: 1200 });
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  for (const name of ['Bar', 'Table']) await workspace.addView(name);
  await page.getByRole('button', { name: 'Enable Mobility' }).click();

  // The table is below the chart.
  const handle = page.locator('[id="1"] > .react-resizable-handle');
  await handle.hover();
  const { x, y } = await handle.boundingBox();
  const row = await page.locator('[id="2"] .slick-row').nth(5).boundingBox();
  expect(row.y).toBeGreaterThan(y);
  await page.mouse.down();
  // Look at every step: the selection comes and goes with the position.
  const selected = new Set();
  for (let step = 1; step <= 25; step += 1) {
    await page.mouse.move(x - 2 * step, y + 10 * step);
    selected.add(await page.evaluate(() => String(getSelection()).trim()));
  }
  await expect(page.locator('.react-grid-item.resizing')).toBeVisible();
  expect([...selected]).toEqual(['']);
  await page.mouse.up();
});

// Plotly draws a little later than the page. It threw an error when the view
// was made again before that; the fixture fails the test on such an error.
test('a chart of Plotly is drawn once when it becomes movable', async ({
  userPage: page,
}) => {
  const workspace = new WorkspacePage(page);
  await workspace.openNew();
  await workspace.selectDataSource('E2E data');
  const view = await workspace.addView('Violin Plot');
  await expect(view.locator('.main-svg').first()).toBeVisible();
  await page.getByRole('button', { name: 'Enable Mobility' }).click();
  await expect(view.locator('.the-drag-handle')).toBeVisible();
  await expect(view.locator('.main-svg').first()).toBeVisible();
  // Long enough for the late error
  await page.waitForTimeout(500);
});
