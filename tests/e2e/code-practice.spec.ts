import { expect, test } from '@playwright/test';

async function getCodePrompt(page: import('@playwright/test').Page): Promise<string> {
  return page.evaluate(() => {
    const lines = document.querySelectorAll('.code-lines .code-row');
    const out: string[] = [];
    for (const row of lines) {
      let line = '';
      for (const el of row.querySelectorAll('[data-idx]')) {
        if (el.classList.contains('nl')) continue;
        line += el.textContent ?? '';
      }
      out.push(line);
    }
    return out.join('\n');
  });
}

async function openCodeMode(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Code' }).click();
  await expect(page.getByRole('region', { name: 'Code typing practice' })).toBeVisible();
}

test.describe('Phase 4 code practice', () => {
  test('switches to Code mode, highlights syntax locally, and supports language/difficulty/exercise selection', async ({
    page,
  }) => {
    await openCodeMode(page);

    // Default Python exercise receives lazy highlight.js keyword token styling
    await expect(page.locator('.code-lines .ch.syn-keyword').first()).toBeVisible();

    // Switch language to C++ and verify grammar loads locally with zero external requests
    const externalRequests: string[] = [];
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (url.origin !== 'http://127.0.0.1:4173' && url.protocol !== 'data:') {
        externalRequests.push(req.url());
      }
    });

    await page.getByLabel('Programming language').selectOption('cpp');
    await expect(page.locator('.lang-badge')).toHaveText('C++');
    await expect(page.locator('.code-lines .ch.syn-keyword').first()).toBeVisible();

    // Switch difficulty to Intermediate via keyboard navigation
    const diff = page.getByRole('radiogroup', { name: 'Difficulty' });
    const beginner = diff.getByRole('radio', { name: 'Beginner' });
    await beginner.focus();
    await page.keyboard.press('ArrowRight');
    await expect(diff.getByRole('radio', { name: 'Intermediate' })).toHaveAttribute(
      'aria-checked',
      'true'
    );

    // Pick a specific exercise from the selector
    const exSelect = page.getByLabel('Exercise');
    const secondOption = await exSelect.locator('option').nth(2).getAttribute('value');
    if (secondOption) {
      await exSelect.selectOption(secondOption);
    }

    // Switch to Mixed mode and verify exercise language is clearly labeled
    await page.getByLabel('Programming language').selectOption('mixed');
    await expect(page.locator('.lang-badge')).toContainText('Mixed');

    expect(externalRequests).toEqual([]);
  });

  test('handles multiline typing, 4-space Tab expansion, corrections, Shift+Tab focus exit, and completion', async ({
    page,
  }) => {
    await openCodeMode(page);
    await page.getByLabel('Programming language').selectOption('python');
    await page.getByLabel('Exercise').selectOption('py-beg-01');
    await expect(page.locator('.exercise-title')).toHaveText('Clamp number');

    const input = page.getByRole('textbox', { name: 'Code typing input area' });
    await input.focus();

    // Verify Shift+Tab is not trapped inside the code typing area
    await page.keyboard.press('Shift+Tab');
    await expect(input).not.toBeFocused();
    await input.focus();

    // Type first line + wrong char on second line? First line: "def clamp(value, low, high):"
    const prompt = await getCodePrompt(page);
    const lines = prompt.split('\n');
    expect(lines[1]?.startsWith('    ')).toBe(true);

    // Mistype first char, backspace, fix it, finish line 1, press Enter, use Tab for 4-space indent
    await page.keyboard.type('x');
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\bincorrect\b/);
    await page.keyboard.press('Backspace');
    await page.keyboard.type(lines[0] as string);
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.type((lines[1] as string).trimStart());

    // Remaining lines using Tab for leading 4-space indentation chunks
    for (let i = 2; i < lines.length; i += 1) {
      await page.keyboard.press('Enter');
      const line = lines[i] as string;
      let rest = line;
      while (rest.startsWith('    ')) {
        await page.keyboard.press('Tab');
        rest = rest.slice(4);
      }
      await page.keyboard.type(rest);
    }

    await expect(page.getByRole('region', { name: 'Code session results' })).toBeVisible();
    await expect(page.getByText('Python', { exact: true })).toBeVisible();
    await expect(page.getByText('assisted', { exact: true })).toBeVisible();
  });

  test('supports Go literal tab indentation cleanly', async ({ page }) => {
    await openCodeMode(page);
    await page.getByLabel('Programming language').selectOption('go');
    await page.getByLabel('Exercise').selectOption('go-beg-03');
    await expect(page.locator('.code-header')).toContainText('Tabs');

    const prompt = await getCodePrompt(page);
    const lines = prompt.split('\n');
    const input = page.getByRole('textbox', { name: 'Code typing input area' });
    await input.focus();

    for (let i = 0; i < lines.length; i += 1) {
      if (i > 0) await page.keyboard.press('Enter');
      const line = lines[i] as string;
      for (const ch of line) {
        if (ch === '\t') {
          await page.keyboard.press('Tab');
        } else {
          await page.keyboard.type(ch);
        }
      }
    }

    await expect(page.getByRole('region', { name: 'Code session results' })).toBeVisible();
    await expect(page.locator('.primary-stats .stat-value', { hasText: '100%' })).toBeVisible();
  });

  test('renders custom code safely as plain text without executing injected HTML', async ({
    page,
  }) => {
    await openCodeMode(page);

    let dialogTriggered = false;
    page.on('dialog', async (d) => {
      dialogTriggered = true;
      await d.dismiss();
    });

    await page.getByRole('button', { name: 'Custom code' }).click();
    await page.getByLabel('Syntax highlighting language').selectOption('html');
    await page
      .locator('#custom-code-textarea')
      .fill('<img src="x" onerror="window.__xss=1" />\n<b>ok</b>');
    await page.getByRole('button', { name: 'Start practice' }).click();

    await expect(page.locator('.exercise-title')).toHaveText('Custom snippet');
    await expect(page.locator('.code-lines img')).toHaveCount(0);
    const xssFlag = await page.evaluate(() => (window as { __xss?: number }).__xss ?? 0);
    expect(xssFlag).toBe(0);
    expect(dialogTriggered).toBe(false);
  });

  test('completes a timed code session at its exact boundary', async ({ page }) => {
    test.setTimeout(30_000);
    await openCodeMode(page);

    await page.getByRole('button', { name: 'Time', exact: true }).click();
    await page.getByRole('button', { name: /more durations/i }).click();
    await page.locator('#code-custom-target-input').fill('10');
    await page.getByRole('button', { name: 'Apply', exact: true }).click();

    const input = page.getByRole('textbox', { name: 'Code typing input area' });
    await input.focus();
    await page.keyboard.type('def ');

    await expect(page.getByRole('region', { name: 'Code session results' })).toBeVisible({
      timeout: 14_000,
    });
    await expect(page.getByText('10s', { exact: true })).toBeVisible();
  });

  test('handles rapid code typing smoothly and keeps layout free of horizontal page overflow', async ({
    page,
  }) => {
    await openCodeMode(page);
    await page.getByLabel('Programming language').selectOption('typescript');
    await page.getByRole('button', { name: 'Next exercise' }).click();

    const prompt = await getCodePrompt(page);
    const firstLine = prompt.split('\n')[0] ?? 'const x = 1;';
    const input = page.getByRole('textbox', { name: 'Code typing input area' });
    await input.focus();

    const started = Date.now();
    await page.keyboard.insertText(firstLine);
    const elapsedMs = Date.now() - started;
    expect(elapsedMs).toBeLessThan(1500);
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\bcorrect\b/);

    for (const vp of [
      { width: 1440, height: 900 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
      { width: 360, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth
      );
      expect(hasOverflow, `overflow at ${vp.width}x${vp.height}`).toBe(false);
    }

    // Theme switching preserves Code workspace cleanly
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('.code-lines .ch.syn-keyword').first()).toBeVisible();
  });

  test('supports focused Symbols drill mode and distinct Next exercise vs Restart', async ({
    page,
  }) => {
    await openCodeMode(page);
    await expect(page.locator('.exercise-title')).not.toHaveText('Loading exercises...');
    const initialTitle = (await page.locator('.exercise-title').textContent()) ?? '';
    await page.getByRole('button', { name: 'Restart session (Esc)' }).click();
    await expect(page.locator('.exercise-title')).toHaveText(initialTitle);

    await page.getByRole('button', { name: 'Next exercise' }).click();
    const nextTitle = (await page.locator('.exercise-title').textContent()) ?? '';
    expect(nextTitle).not.toBe(initialTitle);

    const symbolsBtn = page.getByRole('button', { name: 'Symbols', exact: true });
    await symbolsBtn.click();
    await expect(symbolsBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.exercise-title')).toContainText('symbol check');
  });

  test('supports Topic, Weak keys, and Adaptive focus modes without persisting history by default', async ({
    page,
  }) => {
    await openCodeMode(page);
    await page.getByLabel('Programming language').selectOption('rust');
    await page.getByLabel('Practice focus').selectOption('topic');

    const topicSelect = page.getByLabel('Syntax topic');
    await expect(topicSelect).toBeVisible();
    await topicSelect.selectOption('rust:lifetimes');
    await expect(page.locator('.exercise-title')).toContainText('lifetime');

    await page.getByLabel('Practice focus').selectOption('weak-keys');
    await expect(topicSelect).toBeHidden();

    await page.getByLabel('Practice focus').selectOption('adaptive');
    await expect(page.locator('.code-lines')).toBeVisible();

    const persistedKeys = await page.evaluate(() => Object.keys(window.localStorage));
    expect(persistedKeys).not.toContain('intabkeys.code.recent');
    expect(persistedKeys).not.toContain('intabkeys.text.recent');
  });
});
