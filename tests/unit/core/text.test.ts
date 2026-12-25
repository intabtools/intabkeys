import { describe, expect, it } from 'vitest';
import {
  getCaretPosition,
  isSymbolGrapheme,
  normalizeLineEndings,
  parseTargetText,
  splitGraphemes,
} from '../../../src/core/index.ts';

describe('typing text utilities', () => {
  it('normalizes CRLF and standalone CR line endings to LF', () => {
    expect(normalizeLineEndings('a\r\nb\rc\nd')).toBe('a\nb\nc\nd');
  });

  it('segments user-perceived graphemes instead of UTF-16 code units', () => {
    // Combining acute accent (e + U+0301) and family/ZWJ emoji sequence
    const combining = 'e\u0301';
    const zwjEmoji = '👩\u200d💻';
    expect(combining.length).toBe(2);
    expect(splitGraphemes(combining)).toEqual([combining]);
    expect(splitGraphemes(zwjEmoji)).toEqual([zwjEmoji]);
    expect(splitGraphemes(`cafe\u0301 ${zwjEmoji}!`)).toEqual([
      'c',
      'a',
      'f',
      'e\u0301',
      ' ',
      zwjEmoji,
      '!',
    ]);
  });

  it('classifies symbols excluding letters, digits, and whitespace', () => {
    expect(isSymbolGrapheme('a')).toBe(false);
    expect(isSymbolGrapheme('é')).toBe(false);
    expect(isSymbolGrapheme('e\u0301')).toBe(false);
    expect(isSymbolGrapheme('9')).toBe(false);
    expect(isSymbolGrapheme(' ')).toBe(false);
    expect(isSymbolGrapheme('\n')).toBe(false);
    expect(isSymbolGrapheme(';')).toBe(true);
    expect(isSymbolGrapheme('{')).toBe(true);
    expect(isSymbolGrapheme('=')).toBe(true);
    expect(isSymbolGrapheme('—')).toBe(true);
  });

  it('maps caret positions across multiline normalized text', () => {
    const parsed = parseTargetText('ab\r\ncde\n');
    expect(parsed.lineStarts).toEqual([0, 3, 7]);
    expect(getCaretPosition(parsed, 0)).toEqual({ index: 0, line: 0, column: 0 });
    expect(getCaretPosition(parsed, 2)).toEqual({ index: 2, line: 0, column: 2 });
    expect(getCaretPosition(parsed, 3)).toEqual({ index: 3, line: 1, column: 0 });
    expect(getCaretPosition(parsed, 5)).toEqual({ index: 5, line: 1, column: 2 });
    expect(getCaretPosition(parsed, 7)).toEqual({ index: 7, line: 2, column: 0 });
  });
});
