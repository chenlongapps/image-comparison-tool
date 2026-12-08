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
  const verify = async(wipe = false) => {
    const mirrored = wipe || page.viewportSize()!.width >= 768;
    for (const [i, name] of names.entries()) {
      const file = page.locator(`[title="${name}"]`);
      const row = file.locator('xpath=../../..');
      const dimensions = row.getByText(i === 0 ? '400 × 300' : '800 × 600', { exact: false });
      await expect(file).toBeVisible();
      await expect(dimensions).toBeVisible();
      const f = (await file.boundingBox())!;
      const d = (await dimensions.boundingBox())!;
      const reversed = i === 1 && mirrored;
      expect(reversed ? f.x + f.width : d.x + d.width).toBeLessThanOrEqual(reversed ? d.x : f.x);
      expect(f.x).toBeGreaterThanOrEqual(0);
      expect(d.x + d.width).toBeLessThanOrEqual((page.viewportSize()!).width + 1);
    }
  };
  for (const width of [1280, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    await verify();
    const buttons = page.getByRole('button', { name: 'Remove media' });
    const a = (await buttons.nth(0).boundingBox())!;
    const b = (await buttons.nth(1).boundingBox())!;
    if (width < 768) {
      expect(Math.abs(a.x - b.x)).toBeLessThan(1);
    } else {
      expect(Math.abs(a.x - (width - b.x - b.width))).toBeLessThan(1);
    }
  }
  await page.getByRole('button', { name: 'Swipe compare' }).click();
  await verify(true);
  await page.getByRole('button', { name: 'Swipe compare' }).click();
  await verify();
});
