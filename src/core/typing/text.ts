import type { CaretPosition, TargetGrapheme } from './types.ts';

const LETTER_OR_NUMBER_OR_WS = /[\p{L}\p{N}\s]/u;
const WHITESPACE_PATTERN = /^\s+$/u;

type SegmenterLike = {
  segment(input: string): Iterable<{ segment: string }>;
};

const sharedSegmenter: SegmenterLike | null =
  typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : null;

/** Normalizes CRLF and lone CR line endings to LF. */
export function normalizeLineEndings(text: string): string {
  return text.replace(/\r\n?/g, '\n');
}

/** Splits text into user-perceived grapheme clusters (falls back to code points if Segmenter is absent). */
export function splitGraphemes(text: string): string[] {
  const normalized = normalizeLineEndings(text);
  if (normalized.length === 0) return [];
  if (sharedSegmenter) {
    const out: string[] = [];
    for (const part of sharedSegmenter.segment(normalized)) {
      out.push(part.segment);
    }
    return out;
  }
  return Array.from(normalized);
}

/** Compares two graphemes with canonical Unicode equivalence (NFC), fast-pathing exact matches. */
export function graphemesEqual(a: string, b: string): boolean {
  return a === b || a.normalize('NFC') === b.normalize('NFC');
}

export function isSymbolGrapheme(grapheme: string): boolean {
  // Test absence of letter/number/whitespace so combining marks inside letters (e.g. e + U+0301) stay non-symbols.
  return grapheme.length > 0 && !LETTER_OR_NUMBER_OR_WS.test(grapheme);
}

export function isWhitespaceGrapheme(grapheme: string): boolean {
  return WHITESPACE_PATTERN.test(grapheme);
}

export interface ParsedTarget {
  readonly graphemes: readonly TargetGrapheme[];
  readonly lineStarts: readonly number[];
  readonly wordBoundaries: readonly number[];
}

/** Precomputes grapheme metadata, line start offsets, and word boundary positions once per target. */
export function parseTargetText(rawText: string): ParsedTarget {
  const parts = splitGraphemes(rawText);
  const graphemes: TargetGrapheme[] = [];
  const lineStarts: number[] = [0];
  const wordBoundaries: number[] = [0];

  let line = 0;
  let column = 0;

  for (let i = 0; i < parts.length; i += 1) {
    const value = parts[i] as string;
    const isNewline = value === '\n';
    const isWhitespace = isWhitespaceGrapheme(value);
    const isSymbol = !isWhitespace && isSymbolGrapheme(value);

    graphemes.push({
      index: i,
      value,
      line,
      column,
      isNewline,
      isWhitespace,
      isSymbol,
    });

    if (isNewline) {
      line += 1;
      column = 0;
      lineStarts.push(i + 1);
      wordBoundaries.push(i + 1);
    } else {
      column += 1;
      if (value === ' ') {
        wordBoundaries.push(i + 1);
      }
    }
  }

  return { graphemes, lineStarts, wordBoundaries };
}

/**
 * Returns only the leading spaces and literal tabs of the line starting at `startIndex`.
 * Never returns newlines, symbols, or code characters.
 */
export function getLeadingIndentAt(target: ParsedTarget, startIndex: number): string {
  let out = '';
  for (let i = startIndex; i < target.graphemes.length; i += 1) {
    const ch = target.graphemes[i]?.value;
    if (ch === ' ' || ch === '\t') {
      out += ch;
    } else {
      break;
    }
  }
  return out;
}

/** Resolves a caret index into line/column using precomputed line starts (O(1) at index, O(log L) general). */
export function getCaretPosition(target: ParsedTarget, caretIndex: number): CaretPosition {
  const clamped = Math.max(0, Math.min(caretIndex, target.graphemes.length));
  if (clamped < target.graphemes.length) {
    const cell = target.graphemes[clamped] as TargetGrapheme;
    return { index: clamped, line: cell.line, column: cell.column };
  }
  const lastLine = target.lineStarts.length - 1;
  const lastLineStart = target.lineStarts[lastLine] as number;
  return {
    index: clamped,
    line: lastLine,
    column: clamped - lastLineStart,
  };
}
