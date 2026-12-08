import { expect, test } from '@playwright/test';

const sample = (name: string, width: number, height: number) => ({
  name, mimeType: 'image/svg+xml',
  buffer: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="red"/></svg>`)
});

test('mirrors the metadata in B without changing A, including narrow layouts and swipe mode', async({ page }) => {
  await page.addInitScript(() => localStorage.setItem('locale', 'en'));
  await page.goto('/');
  const names = ['A.svg', 'B-long-file-name-for-width-regression-testing.svg'];
  await page.locator('input[type=file]').first().setInputFiles(sample(names[0], 400, 300));
  await expect(page.locator('[title="A.svg"]')).toBeVisible();
  await page.locator('input[type=file]').first().setInputFiles(sample(names[1], 800, 600));
  const verify = async() => {
    for (const [i, name] of names.entries()) {
      const file = page.locator(`[title="${name}"]`);
      const row = file.locator('xpath=../../..');
      const dimensions = row.getByText(i === 0 ? '400 × 300' : '800 × 600', { exact: false });
      await expect(file).toBeVisible();
      await expect(dimensions).toBeVisible();
      const f = (await file.boundingBox())!;
      const d = (await dimensions.boundingBox())!;
      expect(i === 0 ? d.x + d.width : f.x + f.width).toBeLessThanOrEqual(i === 0 ? f.x : d.x);
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(d.x + d.width).toBeLessThanOrEqual((page.viewportSize()!).width + 1);
    }
  };
  for (const width of [1280, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await verify();
  }
  await page.getByRole('button', { name: 'Swipe compare' }).click();
  await verify();
  await page.getByRole('button', { name: 'Swipe compare' }).click();
  await verify();
});
