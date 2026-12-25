import { expect, test } from '@playwright/test';

test.describe('Phase 1 application shell', () => {
  test('opens directly into workspace with no external requests or console errors', async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const externalRequests: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('request', (request) => {
      const url = new URL(request.url());
      if (url.origin !== 'http://127.0.0.1:4173' && url.protocol !== 'data:') {
        externalRequests.push(request.url());
      }
    });

    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Text practice workspace' })).toBeVisible();
    await expect(page.getByRole('radio', { name: 'Text' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('link', { name: 'Privacy: Runs on your device' })).toBeVisible();

    expect(consoleErrors).toEqual([]);
    expect(externalRequests).toEqual([]);
  });

  test('switches between Text and Code modes via click and keyboard', async ({ page }) => {
    await page.goto('/');

    const textTab = page.getByRole('radio', { name: 'Text' });
    const codeTab = page.getByRole('radio', { name: 'Code' });

    await codeTab.click();
    await expect(codeTab).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('heading', { name: 'Code practice workspace' })).toBeVisible();

    await codeTab.press('ArrowLeft');
    await expect(textTab).toHaveAttribute('aria-checked', 'true');
    await expect(textTab).toBeFocused();
    await expect(page.getByRole('heading', { name: 'Text practice workspace' })).toBeVisible();
  });

  test('cycles and persists theme preference across reloads', async ({ page }) => {
    await page.goto('/');

    const html = page.locator('html');
    const themeBtn = page.getByRole('button', { name: /Theme:/ });

    await expect(html).toHaveAttribute('data-theme-preference', 'system');

    await themeBtn.click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(html).toHaveAttribute('data-theme-preference', 'light');

    await themeBtn.click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(html).toHaveAttribute('data-theme-preference', 'dark');

    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(html).toHaveAttribute('data-theme-preference', 'dark');
  });

  test('navigates between info views and returns to workspace', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('link', { name: 'Privacy', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Privacy' })).toBeVisible();
    await expect(page).toHaveURL(/\/privacy$/);

    await page.getByRole('link', { name: 'About', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'About InTab Keys' })).toBeVisible();

    await page.getByRole('link', { name: 'Help', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Help' })).toBeVisible();

    await page.getByRole('button', { name: 'Back to workspace' }).click();
    await expect(page.getByRole('heading', { name: 'Text practice workspace' })).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
  });

  test('avoids horizontal overflow on desktop, tablet, and mobile viewports', async ({ page }) => {
    const viewports = [
      { width: 1280, height: 800 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ];

    await page.goto('/');

    for (const viewport of viewports) {
      await page.setViewportSize(viewport);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasOverflow, `horizontal overflow at ${viewport.width}x${viewport.height}`).toBe(
        false
      );
    }
  });
});
