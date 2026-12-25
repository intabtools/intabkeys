import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CODE_BEHAVIOR,
  DEFAULT_TEXT_BEHAVIOR,
  getPersonalBestKey,
  getTimeLimitMs,
  isPauseAllowed,
  isPersonalBestEligible,
  validatePracticeConfig,
  type CodePracticeConfig,
  type TextPracticeConfig,
} from '../../../src/core/index.ts';

const baseText: TextPracticeConfig = {
  mode: 'text',
  language: 'en',
  category: 'words',
  format: 'time',
  durationSeconds: 60,
  difficulty: 'normal',
  includeNumbers: false,
  includePunctuation: false,
  includeSymbols: false,
  behavior: { ...DEFAULT_TEXT_BEHAVIOR },
};

const baseCode: CodePracticeConfig = {
  mode: 'code',
  language: 'rust',
  category: 'snippets',
  format: 'exercises',
  exerciseCount: 5,
  difficulty: 'intermediate',
  behavior: { ...DEFAULT_CODE_BEHAVIOR },
};

describe('practice config validation', () => {
  it('accepts valid text and code configurations', () => {
    expect(validatePracticeConfig(baseText).ok).toBe(true);
    expect(validatePracticeConfig(baseCode).ok).toBe(true);
    expect(
      validatePracticeConfig({ ...baseText, format: 'zen', durationSeconds: undefined }).ok
    ).toBe(true);
    expect(
      validatePracticeConfig({
        ...baseText,
        format: 'words',
        durationSeconds: undefined,
        wordCount: 50,
      }).ok
    ).toBe(true);
    expect(
      validatePracticeConfig({
        ...baseCode,
        format: 'lines',
        exerciseCount: undefined,
        lineCount: 20,
      }).ok
    ).toBe(true);
  });

  it('rejects incompatible format/mode and out-of-range targets', () => {
    const cases: unknown[] = [
      { ...baseText, format: 'exercises' },
      { ...baseCode, format: 'words' },
      { ...baseText, durationSeconds: 5 },
      { ...baseText, durationSeconds: 3601 },
      { ...baseText, durationSeconds: 30.5 },
      { ...baseText, format: 'words', durationSeconds: undefined, wordCount: 2 },
      { ...baseText, format: 'zen', durationSeconds: 60 },
      { ...baseCode, exerciseCount: 0 },
      { ...baseCode, format: 'lines', exerciseCount: undefined, lineCount: 999 },
      { ...baseText, language: '   ' },
      { ...baseText, difficulty: 'beginner' },
      { ...baseCode, difficulty: 'expert' },
      { ...baseText, behavior: { ...DEFAULT_TEXT_BEHAVIOR, backspaceMode: 'invalid' } },
      null,
    ];

    for (const candidate of cases) {
      const result = validatePracticeConfig(candidate);
      expect(result.ok, JSON.stringify(candidate)).toBe(false);
    }
  });

  it('enforces pause policy and time limit helpers by format', () => {
    expect(isPauseAllowed('time')).toBe(false);
    expect(isPauseAllowed('exam')).toBe(false);
    expect(isPauseAllowed('words')).toBe(true);
    expect(isPauseAllowed('exercises')).toBe(true);
    expect(isPauseAllowed('lines')).toBe(true);
    expect(isPauseAllowed('completion')).toBe(true);
    expect(isPauseAllowed('zen')).toBe(true);

    expect(getTimeLimitMs(baseText)).toBe(60_000);
    expect(getTimeLimitMs({ ...baseText, format: 'exam', durationSeconds: 300 })).toBe(300_000);
    expect(getTimeLimitMs(baseCode)).toBeNull();
  });

  it('builds distinct personal-best keys for materially different rules', () => {
    const keyBase = getPersonalBestKey(baseText);
    expect(keyBase).toBe(getPersonalBestKey({ ...baseText }));
    expect(keyBase).not.toBe(getPersonalBestKey({ ...baseText, durationSeconds: 30 }));
    expect(keyBase).not.toBe(getPersonalBestKey({ ...baseText, includePunctuation: true }));
    expect(keyBase).not.toBe(
      getPersonalBestKey({
        ...baseText,
        behavior: { ...DEFAULT_TEXT_BEHAVIOR, errorBehavior: 'stop' },
      })
    );
    expect(keyBase).not.toBe(
      getPersonalBestKey({
        ...baseText,
        behavior: { ...DEFAULT_TEXT_BEHAVIOR, backspaceMode: 'disabled' },
      })
    );
    expect(getPersonalBestKey(baseCode)).not.toBe(
      getPersonalBestKey({
        ...baseCode,
        behavior: { ...DEFAULT_CODE_BEHAVIOR, autoIndent: false },
      })
    );
  });

  it('determines personal-best eligibility accurately', () => {
    expect(
      isPersonalBestEligible(baseText, { status: 'completed', isTooShort: false, wasPaused: false })
    ).toBe(true);
    expect(
      isPersonalBestEligible(baseText, { status: 'cancelled', isTooShort: false, wasPaused: false })
    ).toBe(false);
    expect(
      isPersonalBestEligible(baseText, { status: 'completed', isTooShort: true, wasPaused: false })
    ).toBe(false);
    expect(
      isPersonalBestEligible(baseText, { status: 'completed', isTooShort: false, wasPaused: true })
    ).toBe(false);
    expect(
      isPersonalBestEligible(
        { ...baseText, format: 'zen', durationSeconds: undefined },
        { status: 'completed', isTooShort: false, wasPaused: false }
      )
    ).toBe(false);
    expect(
      isPersonalBestEligible(
        { ...baseText, category: 'custom' },
        { status: 'completed', isTooShort: false, wasPaused: false }
      )
    ).toBe(false);
  });
});
