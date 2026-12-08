import { expect, test } from '@playwright/test';

test('Glisse is a decorative layer and the original controls remain clickable', async({ page }) => {
  await page.goto('/');
  const glass = page.locator('.comparison-glass-material').first();
  await expect(glass).toBeVisible();
  await expect(glass).toHaveCSS('pointer-events', 'none');
  await expect(page.locator('.lg-toolbar, .lg-button, .lg-slider')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Swipe compare' })).toBeDisabled();
  await page.getByRole('button', { name: '中', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
});

test('marks the static split view but leaves the A/B clipping layers unsampled', async({ page }) => {
  await page.goto('/');
  const sample = (name: string, fill: string) => ({
    name, mimeType: 'image/svg+xml',
    buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="${fill}"/></svg>`)
  });
  await page.locator('input[type=file]').first().setInputFiles(sample('a.svg', 'red'));
  await expect(page.locator('img[data-glisse-backdrop]')).toHaveCount(1);
  await page.locator('input[type=file]').first().setInputFiles(sample('b.svg', 'blue'));
  await expect(page.locator('img[data-glisse-backdrop]')).toHaveCount(2);
  await page.getByRole('button', { name: 'Swipe compare' }).click();
  await expect(page.locator('img[data-glisse-backdrop]')).toHaveCount(0);
  await expect(page.getByRole('slider', { name: 'Comparison divider' })).toBeVisible();
});
