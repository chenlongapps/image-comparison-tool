import { expect, test } from '@playwright/test';

const REPOSITORY = 'https://github.com/chenlongapps/image-comparison-tool';

for (const settings of [
  { locale: 'en', colorScheme: 'light', label: 'View on GitHub', help: 'Help', more: 'More actions' },
  { locale: 'zh', colorScheme: 'dark', label: '在 GitHub 上查看', help: '使用说明', more: '更多操作' }
] as const) {
  test(`GitHub follows Help on desktop and opens from the keyboard (${settings.locale})`, async({ context, page }) => {
    await page.emulateMedia({ colorScheme: settings.colorScheme });
    await page.setViewportSize({ width: 768, height: 750 });
    await page.addInitScript(locale => localStorage.setItem('locale', locale), settings.locale);
    await context.route(REPOSITORY, route => route.fulfill({ body: 'GitHub repository' }));
    await page.goto('/');

    const help = page.getByRole('button', { name: settings.help });
    const link = page.getByRole('link', { name: settings.label });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('title', settings.label);
    await expect(link).toHaveAttribute('href', REPOSITORY);
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(link.locator('svg path')).toHaveCount(1);
    await expect(link).toHaveText('');
    expect(await link.evaluate(el => {
      const separator = el.previousElementSibling;
      const toolbar = el.parentElement!;
      return separator?.getAttribute('aria-hidden') === 'true'
        && separator?.previousElementSibling?.tagName === 'BUTTON'
        && toolbar.scrollWidth <= toolbar.clientWidth + 1
        && toolbar.getBoundingClientRect().left >= 0
        && toolbar.getBoundingClientRect().right <= window.innerWidth;
    })).toBe(true);

    await help.focus();
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
    const popupPromise = page.waitForEvent('popup');
    await page.keyboard.press('Enter');
    const popup = await popupPromise;
    await expect(popup).toHaveURL(REPOSITORY);
  });

  test(`GitHub is below Help in mobile More without widening the toolbar (${settings.locale})`, async({ context, page }) => {
    await page.emulateMedia({ colorScheme: settings.colorScheme });
    await page.setViewportSize({ width: 320, height: 700 });
    await page.addInitScript(locale => localStorage.setItem('locale', locale), settings.locale);
    await context.route(REPOSITORY, route => route.fulfill({ body: 'GitHub repository' }));
    await page.goto('/');

    const more = page.getByRole('button', { name: settings.more });
    const menu = page.locator('#mobile-toolbar-more');
    await expect(page.getByRole('link', { name: settings.label })).toHaveCount(0);
    const before = await more.evaluate(el => el.parentElement!.getBoundingClientRect().width);
    await more.click();
    const link = menu.getByRole('link', { name: settings.label });
    await expect(link).toBeVisible();
    await expect(link).toHaveText('GitHub');
    await expect(menu.getByRole('button', { name: settings.help }).locator('xpath=following-sibling::*[1]')).toHaveText('GitHub');
    expect(await more.evaluate(el => el.parentElement!.getBoundingClientRect().width)).toBe(before);
    expect(await menu.evaluate(el => el.getBoundingClientRect().right <= window.innerWidth && el.getBoundingClientRect().left >= 0)).toBe(true);

    const popupPromise = page.waitForEvent('popup');
    await link.click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL(REPOSITORY);
    await expect(menu).toHaveCount(0);
    await expect(more).toBeFocused();
  });
}
