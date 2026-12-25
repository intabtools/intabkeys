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

    await expect(page.getByRole('region', { name: 'Text typing practice' })).toBeVisible();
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
    await expect(page.getByRole('region', { name: 'Text typing practice' })).toBeVisible();
  });

  test('follows device theme initially, persists manual toggle per tab session, and resets in new sessions', async ({
    browser,
    baseURL,
  }) => {
    const context = await browser.newContext({ baseURL, colorScheme: 'light' });
    const page = await context.newPage();
    await page.goto('/');

    const html = page.locator('html');
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(html).toHaveAttribute('data-theme-source', 'system');
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();

    // Follows live device scheme changes while no manual override exists
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await expect(html).toHaveAttribute('data-theme-source', 'system');
    await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();

    // Manual toggle switches directly and overrides device changes for the rest of the session
    await page.getByRole('button', { name: 'Switch to light theme' }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(html).toHaveAttribute('data-theme-source', 'session');
    await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();

    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(html).toHaveAttribute('data-theme', 'light');

    // Persists across mode/page navigation and tab reloads
    await page.getByRole('link', { name: 'Privacy', exact: true }).click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await expect(html).toHaveAttribute('data-theme-source', 'session');

    // A fresh tab session has empty sessionStorage and follows device scheme again
    const freshTab = await context.newPage();
    await freshTab.emulateMedia({ colorScheme: 'dark' });
    await freshTab.goto('/');
    await expect(freshTab.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(freshTab.locator('html')).toHaveAttribute('data-theme-source', 'system');

    await context.close();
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
    await expect(page.getByRole('region', { name: 'Text typing practice' })).toBeVisible();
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
