import { expect, test } from '@playwright/test';

const sample = {
  name: 'A.svg',
  mimeType: 'image/svg+xml',
  buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><rect width="100%" height="100%" fill="red"/></svg>')
};

test.beforeEach(async({ page }) => {
  await page.addInitScript(() => localStorage.setItem('locale', 'en'));
  await page.goto('/');
});

test('empty stage is the only thing screen readers can reach', async({ page }) => {
  // 空态覆盖面板时，面板里的上传提示不应该留在 DOM 里被重复朗读
  await expect(page.getByRole('button', { name: 'Choose files' })).toBeVisible();
  await expect(page.getByText('Drop or click to upload', { exact: false })).toHaveCount(0);
});

test('errors reach the alert live region and keep the current media', async({ page }) => {
  await page.locator('input[type=file]').first().setInputFiles(sample);
  await expect(page.getByRole('img', { name: 'A', exact: true })).toBeVisible();

  await page.locator('input[type=file]').first().setInputFiles({
    name: 'notes.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('not media')
  });

  await expect(page.locator('[data-toast-region="error"]')).toContainText('Failed to load');
  await expect(page.getByRole('img', { name: 'A', exact: true })).toBeVisible();
});

test('help body scrolls from the keyboard', async({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.getByRole('button', { name: 'More actions' }).click();
  await page.locator('#mobile-toolbar-more').getByRole('button', { name: 'Help' }).click();

  const body = page.getByRole('dialog').locator('div.overflow-y-auto');
  await expect(body).toHaveAttribute('tabindex', '0');

  await body.focus();
  const before = await body.evaluate((element) => element.scrollTop);
  await page.keyboard.press('PageDown');
  await expect.poll(() => body.evaluate((element) => element.scrollTop)).toBeGreaterThan(before);
});
