import { expect, test } from '@playwright/test';

/**
 * 媒体适配比例必须跟随画布尺寸：旋转屏幕或拖动窗口后，
 * 画面不能被裁掉，也不能缩在角落里只占一块。
 */
const sample = {
  name: 'A.svg',
  mimeType: 'image/svg+xml',
  buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000"><rect width="100%" height="100%" fill="red"/></svg>')
};

test.beforeEach(async({ page }) => {
  await page.addInitScript(() => localStorage.setItem('locale', 'en'));
  await page.goto('/');
});

test('refits the media when the viewport changes', async({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator('input[type=file]').first().setInputFiles(sample);

  const image = page.getByRole('img', { name: 'A', exact: true });
  await expect(image).toBeVisible();

  const imageWidth = () => image.evaluate((element) => element.getBoundingClientRect().width);
  const panelWidth = () => page.locator('[data-media-layer="A"]').evaluate((element) => element.getBoundingClientRect().width);

  // 分栏与叠放两种布局下，媒体都留 32px 呼吸位后铺满短边
  const expectFitToPanel = async() => {
    await expect.poll(async() => Math.abs(await imageWidth() - ((await panelWidth()) - 32))).toBeLessThan(2);
  };

  await expectFitToPanel();

  // 缩窄到手机宽度：媒体重新适配，而不是保持旧尺寸溢出面板
  await page.setViewportSize({ width: 500, height: 1000 });
  await expectFitToPanel();
  expect(await image.evaluate((element) => element.getBoundingClientRect().x)).toBeGreaterThanOrEqual(0);

  // 放大窗口：媒体跟着面板变宽
  await page.setViewportSize({ width: 1600, height: 600 });
  await expectFitToPanel();
});

test('zoom readout toggles between fit and 1:1', async({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.locator('input[type=file]').first().setInputFiles(sample);

  const image = page.getByRole('img', { name: 'A', exact: true });
  const imageWidth = () => image.evaluate((element) => element.getBoundingClientRect().width);

  // 适配状态下读数是「Fit」，点击后按原始像素 1:1 显示
  const fitButton = page.getByRole('button', { name: 'Show actual pixels at 1:1' });
  await expect(fitButton).toHaveText('Fit');
  await fitButton.click();

  const actualButton = page.getByRole('button', { name: 'Fit to panel' });
  await expect(actualButton).toHaveText('100%');
  await expect.poll(imageWidth).toBeCloseTo(1600, 0);

  await actualButton.click();
  await expect(page.getByRole('button', { name: 'Show actual pixels at 1:1' })).toHaveText('Fit');
  await expect.poll(imageWidth).toBeLessThan(1000);
});
