import type { CodeExercise, CodeLanguageId } from './types.ts';

export const PROGRAMMING_SYMBOLS = [
  '{',
  '}',
  '[',
  ']',
  '(',
  ')',
  '<',
  '>',
  ';',
  ':',
  ',',
  '.',
  '=',
  '+',
  '-',
  '*',
  '/',
  '%',
  '&',
  '|',
  '^',
  '!',
  '~',
  '?',
  "'",
  '"',
  '`',
  '\\',
  '@',
  '#',
  '$',
  '_',
] as const;

export interface LanguageCoverageReport {
  readonly language: CodeLanguageId;
  readonly exerciseCount: number;
  readonly totalLines: number;
  readonly minLines: number;
  readonly maxLines: number;
  readonly avgLines: number;
  readonly byDifficulty: Readonly<{ beginner: number; intermediate: number; advanced: number }>;
  readonly categoriesCovered: readonly string[];
  readonly symbolsCovered: readonly string[];
  readonly symbolsMissing: readonly string[];
  readonly symbolCoverageRatio: number;
  readonly hasComments: boolean;
  readonly hasTabs: boolean;
  readonly hasMultiline: boolean;
  readonly hasEscapes: boolean;
}

export function measureLanguageCoverage(
  language: CodeLanguageId,
  exercises: readonly CodeExercise[]
): LanguageCoverageReport {
  const byDifficulty = { beginner: 0, intermediate: 0, advanced: 0 };
  const categories = new Set<string>();
  const combinedParts: string[] = [];
  let totalLines = 0;
  let minLines = Number.POSITIVE_INFINITY;
  let maxLines = 0;
  let hasMultiline = false;
  let hasTabs = false;
  let hasEscapes = false;

  for (const ex of exercises) {
    byDifficulty[ex.difficulty] += 1;
    categories.add(ex.category);
    combinedParts.push(ex.code);
    const lines = ex.code.replace(/\r\n?/g, '\n').split('\n').length;
    totalLines += lines;
    if (lines < minLines) minLines = lines;
    if (lines > maxLines) maxLines = lines;
    if (lines > 1) hasMultiline = true;
    if (ex.code.includes('\t')) hasTabs = true;
    if (/\\[nrt"'\\0]/.test(ex.code)) hasEscapes = true;
  }

  const combined = combinedParts.join('\n');
  const symbolsCovered = PROGRAMMING_SYMBOLS.filter((sym) => combined.includes(sym));
  const symbolsMissing = PROGRAMMING_SYMBOLS.filter((sym) => !combined.includes(sym));
  const hasComments =
    /\/\/|\/\*|<!--/.test(combined) || /(^|\n)\s*#(?!!)/.test(combined) || /--/.test(combined);

  return {
    language,
    exerciseCount: exercises.length,
    totalLines,
    minLines: exercises.length > 0 ? minLines : 0,
    maxLines,
    avgLines: exercises.length > 0 ? Math.round((totalLines / exercises.length) * 10) / 10 : 0,
    byDifficulty,
    categoriesCovered: [...categories].sort(),
    symbolsCovered,
    symbolsMissing,
    symbolCoverageRatio:
      Math.round((symbolsCovered.length / PROGRAMMING_SYMBOLS.length) * 1000) / 1000,
    hasComments,
    hasTabs,
    hasMultiline,
    hasEscapes,
  };
}
