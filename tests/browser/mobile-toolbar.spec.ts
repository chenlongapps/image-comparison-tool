import { expect, test } from '@playwright/test';

test('mobile toolbar has no horizontal overflow and keeps low-frequency actions accessible', async({ page }) => {
  await page.addInitScript(() => localStorage.setItem('locale', 'en'));
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');
  const more = page.getByRole('button', { name: 'More actions' });
  const menu = page.locator('#mobile-toolbar-more');
  await expect(more).toBeVisible();
  for (const width of [320, 360, 390, 767]) {
    await page.setViewportSize({ width, height: 700 });
    expect(await more.evaluate(el => {
      const row = el.parentElement!;
      return row.scrollWidth <= row.clientWidth + 1 && el.getBoundingClientRect().right <= window.innerWidth;
    })).toBe(true);
  }
  await page.setViewportSize({ width: 320, height: 700 });
  await more.click();
  await expect(menu.getByRole('button', { name: 'Clear' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);
  await more.click();
  await menu.getByRole('button', { name: 'English → 中' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
  await page.getByRole('button', { name: '更多操作' }).click();
  await menu.getByRole('button', { name: /简体中文|中文/ }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.locator('input[type=file]').first().setInputFiles({
    name: 'test.svg', mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="50"><rect width="80" height="50" fill="red"/></svg>')
  });
  await expect(page.getByRole('img', { name: 'A' })).toBeVisible();
  await more.click();
  await menu.getByRole('button', { name: 'Clear' }).click();
  // 清空会移除两侧素材，先经过确认框
  const confirm = page.getByRole('dialog');
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByRole('img', { name: 'A' })).toHaveCount(0);
  await more.click();
  await page.mouse.click(10, 300);
  await expect(menu).toHaveCount(0);
  await more.click();
  await menu.getByRole('button', { name: 'Help' }).click();
  await expect(page.getByRole('dialog').getByText('How it works')).toBeVisible();
  await page.reload();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(more).toBeHidden();
  await expect(page.getByRole('button', { name: '中', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Help' })).toBeVisible();
});
