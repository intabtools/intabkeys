import { expect, test } from '@playwright/test';

async function getPromptText(page: import('@playwright/test').Page): Promise<string> {
  return page.evaluate(() => {
    const flow = document.querySelector('.words-flow');
    if (!flow) return '';
    let out = '';
    for (const el of flow.querySelectorAll('[data-idx]')) {
      if (el.classList.contains('newline')) {
        out += '\n';
      } else if (el.hasAttribute('data-space')) {
        out += ' ';
      } else {
        out += el.textContent ?? '';
      }
    }
    return out;
  });
}

test.describe('Phase 3 text practice', () => {
  test('renders visible word spacing and supports typing across words, errors, correction, and restart', async ({
    page,
  }) => {
    await page.goto('/');

    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();

    const prompt = await getPromptText(page);
    expect(prompt.split(' ').length).toBeGreaterThan(10);

    // Regression: ensure rendered space elements have non-zero width
    const spaceWidth = await page.evaluate(() => {
      const el = document.querySelector('[data-space="true"]');
      return el ? el.getBoundingClientRect().width : 0;
    });
    expect(spaceWidth).toBeGreaterThan(5);

    // Type first character correctly, second character incorrectly
    const first = prompt[0] as string;
    const secondWrong = prompt[1] === 'x' ? 'z' : 'x';
    await page.keyboard.type(first + secondWrong);

    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\bcorrect\b/);
    await expect(page.locator('[data-idx="1"]')).toHaveClass(/\bincorrect\b/);

    // Correct via Backspace and retype first full word + space accurately
    await page.keyboard.press('Backspace');
    await expect(page.locator('[data-idx="1"]')).toHaveClass(/\buntyped\b/);
    const firstSpaceIdx = prompt.indexOf(' ');
    expect(firstSpaceIdx).toBeGreaterThan(1);
    await page.keyboard.type(prompt.slice(1, firstSpaceIdx + 1));
    await expect(page.locator(`[data-idx="${firstSpaceIdx}"]`)).toHaveClass(/\bcorrect\b/);
    await expect(page.locator('[data-idx="1"]')).toHaveClass(/\bcorrect\b/);
    await expect(page.locator('[data-idx="1"]')).toHaveClass(/\bcorrected\b/);

    // Restart via Escape resets caret and counters
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\buntyped\b/);
  });

  test('completes a custom text session, blocks paste in practice, and shows results', async ({
    page,
  }) => {
    await page.goto('/');

    // Open Custom modal via Content category dropdown and enter a short multiline passage
    await page.getByLabel('Content category').selectOption('custom');
    const modalBox = page.locator('#custom-practice-textarea');
    await modalBox.fill('hi ok\ngo');
    await page.getByRole('button', { name: 'Start practice' }).click();

    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();

    // Paste should be blocked during active practice
    await page.evaluate(() => {
      const target = document.querySelector('textarea.typing-input');
      if (!target) return;
      const dt = new DataTransfer();
      dt.setData('text/plain', 'hi ok');
      target.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, cancelable: true }));
    });
    await expect(page.getByRole('status')).toContainText(
      /Paste is disabled during standard practice/i
    );

    // Complete multiline custom passage
    await page.keyboard.type('hi ok');
    await page.keyboard.press('Enter');
    await page.keyboard.type('go');

    await expect(page.getByRole('region', { name: 'Session results' })).toBeVisible();
    await expect(page.getByText('wpm', { exact: true })).toBeVisible();
    await expect(page.getByText('acc', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Next passage' })).toBeVisible();
  });

  test('supports IME composition commits without intermediate errors', async ({ page }) => {
    await page.goto('/');

    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();
    const prompt = await getPromptText(page);
    const firstTwo = prompt.slice(0, 2);

    await page.evaluate((text) => {
      const target = document.querySelector('textarea.typing-input') as HTMLTextAreaElement;
      target.dispatchEvent(new CompositionEvent('compositionstart', { data: '' }));
      target.dispatchEvent(new CompositionEvent('compositionupdate', { data: '…' }));
      target.dispatchEvent(new CompositionEvent('compositionend', { data: text }));
    }, firstTwo);

    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\bcorrect\b/);
    await expect(page.locator('[data-idx="1"]')).toHaveClass(/\bcorrect\b/);
    await expect(page.locator('[data-idx="2"]')).toHaveClass(/\buntyped\b/);
  });

  test('supports Zen free typing and manual completion with pause/resume', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: 'Zen', exact: true }).click();
    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();
    await page.keyboard.type('calm typing');
    await expect(page.locator('.zen-text')).toHaveText('calm typing');

    await page.getByRole('button', { name: 'Pause' }).click();
    await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
    await page.getByRole('button', { name: 'Resume' }).click();
    await page.getByRole('button', { name: 'Finish' }).click();

    await expect(page.getByRole('region', { name: 'Session results' })).toBeVisible();
    await expect(page.getByText(/Session was paused/i)).toBeVisible();
  });

  test('handles mobile viewport without horizontal overflow and allows tap-to-focus typing', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    const stage = page.locator('.stage-surface');
    await stage.click();
    const prompt = await getPromptText(page);
    await page.keyboard.type(prompt.slice(0, 4));
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\bcorrect\b/);
  });

  test('respects prefers-reduced-motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');

    const caretAnimation = await page.evaluate(() => {
      const caret = document.querySelector('.caret');
      return caret ? getComputedStyle(caret).animationName : '';
    });
    expect(caretAnimation).toBe('none');
  });

  test('completes a real timed session at its exact duration boundary', async ({ page }) => {
    test.setTimeout(30_000);
    await page.goto('/');

    // Open custom duration popover and configure minimum 10s timed test
    await page.getByRole('button', { name: /more durations/i }).click();
    await page.locator('#custom-target-input').fill('10');
    await page.getByRole('button', { name: 'Apply', exact: true }).click();

    await expect(page.locator('.metric.timer')).toHaveText('10s');

    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();
    const prompt = await getPromptText(page);
    await page.keyboard.type(prompt.slice(0, 12));

    // Wait for real-clock 10s expiration + 200ms ticker
    await expect(page.getByRole('region', { name: 'Session results' })).toBeVisible({
      timeout: 14_000,
    });
    await expect(page.getByText('10s', { exact: true })).toBeVisible();
  });

  test('tracks active-word highlight across advance, backspace, and viewport resize', async ({
    page,
  }) => {
    await page.goto('/');

    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();
    const prompt = await getPromptText(page);
    const firstSpace = prompt.indexOf(' ');
    const firstWord = prompt.slice(0, firstSpace);
    const secondSpace = prompt.indexOf(' ', firstSpace + 1);
    const secondWord = prompt.slice(firstSpace + 1, secondSpace);

    await expect(page.locator('.word-chars.is-active')).toHaveText(firstWord);
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\bis-current\b/);

    // Advance past space into second word
    await page.keyboard.type(`${firstWord} `);
    await expect(page.locator('.word-chars.is-active')).toHaveText(secondWord);
    await expect(page.locator(`[data-idx="${firstSpace + 1}"]`)).toHaveClass(/\bis-current\b/);

    // Resize viewport and confirm progress & active word remain intact
    await page.setViewportSize({ width: 820, height: 900 });
    await expect(page.locator('.word-chars.is-active')).toHaveText(secondWord);
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\bcorrect\b/);

    // Backspace across space returns active highlight to first word
    await page.keyboard.press('Backspace');
    await expect(page.locator('.word-chars.is-active')).toHaveText(firstWord);
  });

  test('matches independently calculated accuracy and character counts from live to results', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByLabel('Content category').selectOption('custom');
    await page.locator('#custom-practice-textarea').fill('alpha beta'); // 10 chars
    await page.getByRole('button', { name: 'Start practice' }).click();

    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();
    // 10 correct chars + 1 wrong attempt ('z') backspaced & fixed = 10/11 = 90.9% accuracy
    await page.keyboard.type('z');
    await page.keyboard.press('Backspace');
    await page.keyboard.type('alpha beta');

    await expect(page.getByRole('region', { name: 'Session results' })).toBeVisible();
    await expect(page.getByText('90.9%', { exact: true })).toBeVisible();
    await expect(page.getByText('10/0/0/1', { exact: true })).toBeVisible();
  });

  test('ignores stale IME composition end after restart and blocks replacement input', async ({
    page,
  }) => {
    await page.goto('/');
    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();

    await page.evaluate(() => {
      const target = document.querySelector('textarea.typing-input') as HTMLTextAreaElement;
      target.dispatchEvent(new CompositionEvent('compositionstart', { data: '' }));
    });
    // Restart via button while IME composition is pending (Escape belongs to the IME popup)
    await page.getByRole('button', { name: 'Restart session (Esc)' }).click();
    // Stale compositionend arrives after restart
    await page.evaluate(() => {
      const target = document.querySelector('textarea.typing-input') as HTMLTextAreaElement;
      target.dispatchEvent(new CompositionEvent('compositionend', { data: 'stale' }));
    });
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\buntyped\b/);

    // Replacement/autofill event is rejected cleanly
    await page.evaluate(() => {
      const target = document.querySelector('textarea.typing-input') as HTMLTextAreaElement;
      target.dispatchEvent(
        new InputEvent('beforeinput', {
          inputType: 'insertReplacementText',
          data: 'injected',
          cancelable: true,
        })
      );
    });
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\buntyped\b/);
  });

  test('supports non-cancelable mobile input fallback exactly once', async ({ page }) => {
    await page.goto('/');
    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();
    const prompt = await getPromptText(page);
    const first = prompt[0] as string;

    await page.evaluate((ch) => {
      const target = document.querySelector('textarea.typing-input') as HTMLTextAreaElement;
      target.value = ch;
      target.dispatchEvent(new InputEvent('input', { inputType: 'insertText', data: ch }));
    }, first);

    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\bcorrect\b/);
    await expect(page.locator('[data-idx="1"]')).toHaveClass(/\buntyped\b/);
  });

  test('toggles modifier buttons cleanly without shifting layout and restarts active sessions', async ({
    page,
  }) => {
    await page.goto('/');

    const punct = page.getByRole('button', { name: 'Punctuation', exact: true });
    const numbers = page.getByRole('button', { name: 'Numbers', exact: true });
    const symbols = page.getByRole('button', { name: 'Symbols', exact: true });

    await expect(punct).toHaveAttribute('aria-pressed', 'false');
    await expect(numbers).toHaveAttribute('aria-pressed', 'false');
    await expect(symbols).toHaveAttribute('aria-pressed', 'false');

    const beforePunctBox = await punct.boundingBox();
    const beforeNumbersBox = await numbers.boundingBox();
    expect(beforePunctBox).not.toBeNull();
    expect(beforeNumbersBox).not.toBeNull();

    // Start typing, then toggle Punctuation to verify state, constant geometry, and clean reset
    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();
    const prompt = await getPromptText(page);
    await page.keyboard.type(prompt.slice(0, 2));
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\bcorrect\b/);

    await punct.click();
    await expect(punct).toHaveAttribute('aria-pressed', 'true');
    await expect(punct).toHaveClass(/\bselected\b/);
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\buntyped\b/);

    const afterPunctBox = await punct.boundingBox();
    const afterNumbersBox = await numbers.boundingBox();
    expect(Math.abs((afterPunctBox?.width ?? 0) - (beforePunctBox?.width ?? 0))).toBeLessThan(1);
    expect(Math.abs((afterNumbersBox?.x ?? 0) - (beforeNumbersBox?.x ?? 0))).toBeLessThan(1);

    await numbers.click();
    await symbols.click();
    await expect(numbers).toHaveAttribute('aria-pressed', 'true');
    await expect(symbols).toHaveAttribute('aria-pressed', 'true');

    await punct.click();
    await expect(punct).toHaveAttribute('aria-pressed', 'false');
  });

  test('supports visible difficulty selection with Medium label and keyboard navigation', async ({
    page,
  }) => {
    await page.goto('/');

    const group = page.getByRole('radiogroup', { name: 'Difficulty' });
    await expect(group).toBeVisible();

    const easy = group.getByRole('radio', { name: 'Easy' });
    const medium = group.getByRole('radio', { name: 'Medium' });
    const hard = group.getByRole('radio', { name: 'Hard' });
    const expert = group.getByRole('radio', { name: 'Expert' });

    await expect(medium).toHaveAttribute('aria-checked', 'true');
    await expect(group.getByRole('radio', { name: 'Normal' })).toHaveCount(0);

    await medium.focus();
    await page.keyboard.press('ArrowRight');
    await expect(hard).toHaveAttribute('aria-checked', 'true');
    await expect(hard).toBeFocused();

    await page.keyboard.press('End');
    await expect(expert).toHaveAttribute('aria-checked', 'true');

    await page.keyboard.press('Home');
    await expect(easy).toHaveAttribute('aria-checked', 'true');

    await medium.click();
    await expect(medium).toHaveAttribute('aria-checked', 'true');
  });

  test('justifies cohesive prose passages on wide desktop while keeping words left-aligned', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');

    const flow = page.locator('.words-flow');
    await expect(flow).not.toHaveClass(/\bjustified\b/);
    const wordsAlign = await flow.evaluate((el) => getComputedStyle(el).textAlign);
    expect(wordsAlign).toBe('left');

    await page.getByLabel('Content category').selectOption('paragraphs');
    await expect(flow).toHaveClass(/\bjustified\b/);
    const paraAlign = await flow.evaluate((el) => getComputedStyle(el).textAlign);
    expect(paraAlign).toBe('justify');

    // Verify caret and active-word highlight align inside justified prose
    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();
    const prompt = await getPromptText(page);
    const firstSpace = prompt.indexOf(' ');
    const firstWord = prompt.slice(0, firstSpace);
    const secondSpace = prompt.indexOf(' ', firstSpace + 1);
    const secondWord = prompt.slice(firstSpace + 1, secondSpace);

    await expect(page.locator('.word-chars.is-active')).toHaveText(firstWord);
    await page.keyboard.type(`${firstWord} `);
    await expect(page.locator('.word-chars.is-active')).toHaveText(secondWord);

    await expect
      .poll(
        () =>
          page.evaluate((idx) => {
            const caret = document.querySelector('.caret');
            const target = document.querySelector(`[data-idx="${idx}"]`);
            if (!caret || !target) return false;
            const caretRect = caret.getBoundingClientRect();
            const targetRect = target.getBoundingClientRect();
            return (
              Math.abs(caretRect.left - targetRect.left) < 4 &&
              Math.abs(caretRect.top - targetRect.top) < 12
            );
          }, firstSpace + 1),
        { timeout: 2000 }
      )
      .toBe(true);
  });

  test('renders toolbar without horizontal overflow or clipped controls on narrow 360px mobile', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 844 });
    await page.goto('/');

    const metrics = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth > window.innerWidth;
      const vw = window.innerWidth;
      const clipped: string[] = [];
      for (const el of document.querySelectorAll('.toolbar button, .toolbar select')) {
        const rect = el.getBoundingClientRect();
        if (rect.width === 0) continue;
        if (rect.left < -1 || rect.right > vw + 1) {
          clipped.push((el.textContent ?? el.getAttribute('aria-label') ?? 'control').trim());
        }
      }
      return { overflow, clipped };
    });

    expect(metrics.overflow).toBe(false);
    expect(metrics.clipped).toEqual([]);
  });

  test('uses distinct Word count format and Random words content labels and hides irrelevant modifiers', async ({
    page,
  }) => {
    await page.goto('/');

    const formatGroup = page.getByRole('group', { name: 'Practice format' });
    await expect(
      formatGroup.getByRole('button', { name: 'Word count', exact: true })
    ).toBeVisible();
    await expect(formatGroup.getByRole('button', { name: 'Words', exact: true })).toHaveCount(0);

    const contentSelect = page.getByLabel('Content category');
    await expect(contentSelect.locator('option[value="words"]')).toHaveText('Random words');

    // Modifiers apply to Random words and hide when switching to Sentences
    await expect(page.getByRole('group', { name: 'Add to random words' })).toBeVisible();
    await contentSelect.selectOption('sentences');
    await expect(page.getByRole('group', { name: 'Add to random words' })).toHaveCount(0);

    // Format Zen hides content & difficulty rows entirely
    await formatGroup.getByRole('button', { name: 'Zen', exact: true }).click();
    await expect(page.getByLabel('Content category')).toHaveCount(0);
    await expect(page.getByRole('radiogroup', { name: 'Difficulty' })).toHaveCount(0);
  });

  test('supports independent Capitalization modifier, drills option, and case-sensitive errors', async ({
    page,
  }) => {
    await page.goto('/');

    const capBtn = page.getByRole('button', { name: 'Capitalization', exact: true });
    await expect(capBtn).toHaveAttribute('aria-pressed', 'false');
    await capBtn.click();
    await expect(capBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(capBtn).toHaveClass(/\bselected\b/);

    // Verify Capitalization drills option exists in the content dropdown
    await page.getByLabel('Content category').selectOption('capitalization');
    const prompt = await getPromptText(page);
    expect(prompt).toMatch(/[A-Z]/);

    // First char is uppercase: typing lowercase version must register as incorrect
    const first = prompt[0] as string;
    const wrongCase = /[A-Z]/.test(first) ? first.toLowerCase() : 'X';
    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();
    await page.keyboard.type(wrongCase);
    await expect(page.locator('[data-idx="0"]')).toHaveClass(/\bincorrect\b/);
  });

  test('auto-pauses eligible sessions on inactivity and resumes on first typed character', async ({
    page,
  }) => {
    test.setTimeout(25_000);
    await page.goto('/');

    // Complete format on custom text is eligible for automatic 10s inactivity pause
    await page.getByRole('button', { name: 'Complete', exact: true }).click();
    await page.getByLabel('Content category').selectOption('custom');
    await page.locator('#custom-practice-textarea').fill('hello');
    await page.getByRole('button', { name: 'Start practice' }).click();

    const input = page.getByRole('textbox', { name: 'Typing input area' });
    await input.focus();
    await page.keyboard.type('h');

    // Wait just past the default 10s inactivity threshold
    await expect(page.getByText(/Start typing to resume/i)).toBeVisible({ timeout: 13_000 });

    // Resuming by typing 'e' preserves 'e' exactly once and completes cleanly
    await page.keyboard.type('ello');
    await expect(page.getByRole('region', { name: 'Session results' })).toBeVisible();
    await expect(page.getByText(/paused automatically due to inactivity/i)).toBeVisible();
  });
});
