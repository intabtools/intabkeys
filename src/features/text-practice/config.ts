import {
  DEFAULT_AUTO_PAUSE_ENABLED,
  DEFAULT_AUTO_PAUSE_SECONDS,
  DEFAULT_TEXT_BEHAVIOR,
  DURATION_PRESETS_SECONDS,
  MAX_DURATION_SECONDS,
  MAX_WORD_COUNT,
  MIN_DURATION_SECONDS,
  MIN_WORD_COUNT,
  WORD_COUNT_PRESETS,
  type TextDifficulty,
  type TextPracticeConfig,
  type TextTestFormat,
} from '../../core/index.ts';
import type { TextCategory } from '../../content/registry.ts';

export interface CategoryOption {
  readonly id: TextCategory;
  readonly label: string;
}

export interface FormatOption {
  readonly id: TextTestFormat;
  readonly label: string;
}

export interface DifficultyOption {
  readonly id: TextDifficulty;
  readonly label: string;
}

export const TEXT_CATEGORY_OPTIONS: readonly CategoryOption[] = [
  { id: 'words', label: 'Random words' },
  { id: 'sentences', label: 'Sentences' },
  { id: 'paragraphs', label: 'Paragraphs' },
  { id: 'quotes', label: 'Quotes' },
  { id: 'numbers', label: 'Number drills' },
  { id: 'punctuation', label: 'Punctuation drills' },
  { id: 'symbols', label: 'Symbol drills' },
  { id: 'capitalization', label: 'Capitalization drills' },
  { id: 'weak-keys', label: 'Weak keys' },
  { id: 'custom', label: 'Custom text' },
];

export const TEXT_FORMAT_OPTIONS: readonly FormatOption[] = [
  { id: 'time', label: 'Time' },
  { id: 'words', label: 'Word count' },
  { id: 'completion', label: 'Complete' },
  { id: 'zen', label: 'Zen' },
  { id: 'exam', label: 'Exam' },
];

export const TEXT_DIFFICULTY_OPTIONS: readonly DifficultyOption[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'normal', label: 'Medium' },
  { id: 'hard', label: 'Hard' },
  { id: 'expert', label: 'Expert' },
];

export const TEXT_DURATION_PRESETS = DURATION_PRESETS_SECONDS;
export const TEXT_WORD_PRESETS = WORD_COUNT_PRESETS;

export const DEFAULT_TEXT_CONFIG: TextPracticeConfig = {
  mode: 'text',
  language: 'en',
  category: 'words',
  format: 'time',
  durationSeconds: 30,
  difficulty: 'normal',
  includeNumbers: false,
  includePunctuation: false,
  includeSymbols: false,
  includeCapitalization: false,
  behavior: {
    ...DEFAULT_TEXT_BEHAVIOR,
    autoPauseEnabled: DEFAULT_AUTO_PAUSE_ENABLED,
    autoPauseSeconds: DEFAULT_AUTO_PAUSE_SECONDS,
  },
};

export function formatSupportsDuration(format: TextTestFormat): boolean {
  return format === 'time' || format === 'exam';
}

export function categorySupportsModifiers(category: TextCategory): boolean {
  return category === 'words';
}

export function formatDurationLabel(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = seconds / 60;
  return Number.isInteger(mins) ? `${mins}m` : `${seconds}s`;
}

export function clampCustomDuration(raw: number): number | null {
  if (!Number.isInteger(raw) || raw < MIN_DURATION_SECONDS || raw > MAX_DURATION_SECONDS) {
    return null;
  }
  return raw;
}

export function clampCustomWordCount(raw: number): number | null {
  if (!Number.isInteger(raw) || raw < MIN_WORD_COUNT || raw > MAX_WORD_COUNT) {
    return null;
  }
  return raw;
}

export function normalizeConfigForChange(
  current: TextPracticeConfig,
  patch: Partial<TextPracticeConfig>
): TextPracticeConfig {
  const next: TextPracticeConfig = {
    ...current,
    ...patch,
    behavior: { ...current.behavior, ...(patch.behavior ?? {}) },
  };

  if (next.format === 'time' || next.format === 'exam') {
    next.durationSeconds = patch.durationSeconds ?? current.durationSeconds ?? 30;
    delete next.wordCount;
  } else if (next.format === 'words') {
    next.wordCount = patch.wordCount ?? current.wordCount ?? 25;
    delete next.durationSeconds;
  } else {
    delete next.durationSeconds;
    delete next.wordCount;
  }

  // Keep modifiers enabled only for compatible categories
  if (!categorySupportsModifiers(next.category as TextCategory)) {
    next.includeNumbers = false;
    next.includePunctuation = false;
    next.includeSymbols = false;
    next.includeCapitalization = false;
  }

  // Quotes, custom text, and exam passages use fixed prose formats when appropriate
  if (patch.category === 'quotes' && next.format === 'words') {
    next.format = 'completion';
    delete next.wordCount;
  }
  if (patch.category === 'custom' && next.format === 'words') {
    next.format = 'completion';
    delete next.wordCount;
  }

  return next;
}
