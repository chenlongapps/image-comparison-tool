import { expect, test } from '@playwright/test';

test('help dialog is a labelled modal that traps focus and hands it back', async({ page }) => {
  await page.addInitScript(() => localStorage.setItem('locale', 'en'));
  await page.goto('/');

  const trigger = page.getByRole('button', { name: 'Help' });
  await trigger.click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-modal', 'true');
  const labelledBy = await dialog.getAttribute('aria-labelledby');
  await expect(page.locator(`#${labelledBy}`)).toHaveText('How it works');

  // 打开时焦点进入面板，背景滚动被锁住
  expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('hidden');

  // 连续 Tab 不会把焦点交给背景内容
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }

  // Esc 关闭后恢复滚动，并把焦点还给「Help」按钮
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(() => document.body.style.overflow)).toBe('');
  await expect(trigger).toBeFocused();
});

test('help dialog fits a phone screen without horizontal overflow', async({ page }) => {
  await page.addInitScript(() => localStorage.setItem('locale', 'en'));
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/');

  await page.getByRole('button', { name: 'More actions' }).click();
  await page.locator('#mobile-toolbar-more').getByRole('button', { name: 'Help' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(el => {
    const rect = el.getBoundingClientRect();
    return rect.left >= 0 && rect.right <= window.innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1;
  })).toBe(true);

  // 内容可滚动，页脚的「Got it」始终在视口内
  const body = dialog.locator('div.overflow-y-auto').first();
  expect(await body.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  await expect(dialog.getByRole('button', { name: 'Got it' })).toBeInViewport();
});
