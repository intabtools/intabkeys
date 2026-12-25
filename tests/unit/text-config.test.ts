import { describe, expect, it } from 'vitest';
import {
  DEFAULT_TEXT_CONFIG,
  clampCustomDuration,
  clampCustomWordCount,
  normalizeConfigForChange,
} from '../../src/features/text-practice/config.ts';

describe('text practice configuration helpers', () => {
  it('validates custom duration and word count bounds', () => {
    expect(clampCustomDuration(10)).toBe(10);
    expect(clampCustomDuration(3600)).toBe(3600);
    expect(clampCustomDuration(9)).toBeNull();
    expect(clampCustomDuration(3601)).toBeNull();
    expect(clampCustomWordCount(5)).toBe(5);
    expect(clampCustomWordCount(1000)).toBe(1000);
    expect(clampCustomWordCount(4)).toBeNull();
    expect(clampCustomWordCount(1001)).toBeNull();
  });

  it('normalizes incompatible modifiers and format fields on change', () => {
    const withMods = normalizeConfigForChange(DEFAULT_TEXT_CONFIG, {
      includeNumbers: true,
      includePunctuation: true,
    });
    expect(withMods.includeNumbers).toBe(true);

    const switchedToQuotes = normalizeConfigForChange(withMods, { category: 'quotes' });
    expect(switchedToQuotes.includeNumbers).toBe(false);
    expect(switchedToQuotes.includePunctuation).toBe(false);

    const switchedToWords = normalizeConfigForChange(DEFAULT_TEXT_CONFIG, { format: 'words' });
    expect(switchedToWords.durationSeconds).toBeUndefined();
    expect(switchedToWords.wordCount).toBe(25);

    const customFromWords = normalizeConfigForChange(switchedToWords, { category: 'custom' });
    expect(customFromWords.format).toBe('completion');
    expect(customFromWords.wordCount).toBeUndefined();
  });
});
