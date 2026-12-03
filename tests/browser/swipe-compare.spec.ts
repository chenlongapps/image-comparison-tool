import { expect, test, type Page } from '@playwright/test';

import { transparentAnimation } from '@/tests/browser/fixtures/animation';

const sample = (name: string, color: string, width = 400, height = 300) => ({
  name,
  mimeType: 'image/svg+xml',
  buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="${color}"/></svg>`)
});

async function loadPair(page: Page, right = sample('B.svg', 'blue')) {
  await page.locator('input[type=file]').first().setInputFiles(sample('A.svg', 'red'));
  await expect(page.getByRole('img', { name: 'A', exact: true })).toBeVisible();
  await page.locator('input[type=file]').first().setInputFiles(right);
  await expect(page.getByRole('button', { name: 'Swipe compare' })).toBeEnabled();
}

test.beforeEach(async({ page }) => {
  await page.addInitScript(() => localStorage.setItem('locale', 'en'));
  await page.goto('/');
});

test('overlays the original media, moves only the divider and returns to the split view', async({ page }) => {
  const toggle = page.getByRole('button', { name: 'Swipe compare' });
  await expect(toggle).toBeDisabled();
  await loadPair(page, sample('B.svg', 'blue', 800, 600));
  const layer = (side: string) => page.locator(`[data-media-layer="${side}"]`);
  const imageA = await layer('A').locator('img').elementHandle();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  const divider = page.getByRole('slider', { name: 'Comparison divider' });
  await expect(divider).toHaveAttribute('aria-valuenow', '50');

  const bounds = (await layer('A').boundingBox())!;
  expect(await layer('B').boundingBox()).toEqual(bounds);
  const imageWidth = (side: string) => layer(side).locator('img').evaluate(el => el.getBoundingClientRect().width);
  await expect.poll(async() => (await imageWidth('B')) / (await imageWidth('A'))).toBeCloseTo(2);
  const move = (await divider.boundingBox())!;
  await page.mouse.move(move.x + move.width / 2, move.y + move.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.75, move.y + move.height / 2, { steps: 8 });
  await page.mouse.up();
  await expect(divider).toHaveAttribute('aria-valuenow', '75');
  const panTransform = () => layer('A').locator('div').first().evaluate(el => getComputedStyle(el).transform);
  const initialTransform = await panTransform();
  await divider.press('ArrowLeft');
  await expect(divider).toHaveAttribute('aria-valuenow', '74');
  expect(await panTransform()).toBe(initialTransform);
  await divider.press('Home');
  await expect(divider).toHaveAttribute('aria-valuetext', 'A 0% · B 100%');
  await divider.press('End');
  await expect(divider).toHaveAttribute('aria-valuetext', 'A 100% · B 0%');

  await toggle.click();
  await expect(divider).toHaveCount(0);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  expect(await imageA!.evaluate(el => el.isConnected)).toBe(true);
  expect((await layer('A').boundingBox())!.width).toBeLessThan(bounds.width);
  await toggle.click();
  await expect(divider).toHaveAttribute('aria-valuenow', '50');
  await page.getByRole('button', { name: 'Remove media' }).first().click();
  await expect(divider).toHaveCount(0);
  await expect(toggle).toBeDisabled();
  await expect(page.getByRole('img', { name: 'B', exact: true })).toBeVisible();
});

test('keeps both animation canvases mounted and playback controls usable', async({ page }) => {
  await page.locator('input[type=file]').first().setInputFiles(transparentAnimation());
  await expect(page.locator('canvas[aria-label="A"]')).toBeVisible();
  await page.locator('input[type=file]').first().setInputFiles(transparentAnimation());
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toHaveCount(2);
  const second = await page.locator('canvas[aria-label="B"]').elementHandle();
  await page.getByRole('button', { name: 'Swipe compare' }).click();
  await page.getByRole('button', { name: 'Play', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(2);
  await page.getByRole('button', { name: 'Pause', exact: true }).last().click();
  await expect(page.getByRole('button', { name: 'Play', exact: true })).toHaveCount(2);
  expect(await second!.evaluate(el => el.isConnected)).toBe(true);
});

test.describe('touch view', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 660 } });
  test('drags the divider by touch without panning', async({ page }) => {
    await loadPair(page);
    await page.getByRole('button', { name: 'Swipe compare' }).tap();
    const divider = page.getByRole('slider', { name: 'Comparison divider' });
    const box = (await divider.boundingBox())!;
    const y = Math.round(box.y + box.height / 2);
    const transform = () => page.locator('[data-media-layer="A"] > div').evaluate(el => getComputedStyle(el).transform);
    const initial = await transform();
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: Math.round(box.x + box.width / 2), y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 105, y }] });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(divider).toHaveAttribute('aria-valuenow', '28');
    expect(await transform()).toBe(initial);
    await cdp.detach();
  });
});
