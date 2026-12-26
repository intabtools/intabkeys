import { expect, test } from '@playwright/test';

for (const mode of ['Text', 'Code']) {
  test(`${mode} restores body focus without typing`, async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: mode }).click();
    const input = page.locator('.typing-input');
    await expect(page.locator('[data-idx="0"]')).toBeVisible();
    await input.focus();
    await input.blur();
    await page.keyboard.press('Space');
    await expect(input).toBeFocused();
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/untyped/);
    await page.locator(mode === 'Text' ? '.stage-surface' : '.code-panel').click();
    await expect(input).toBeFocused();
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/untyped/);
  });
}
