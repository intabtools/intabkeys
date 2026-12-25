import {
  DEFAULT_AUTO_PAUSE_ENABLED,
  DEFAULT_AUTO_PAUSE_SECONDS,
  DEFAULT_CODE_BEHAVIOR,
  DURATION_PRESETS_SECONDS,
  MAX_DURATION_SECONDS,
  MAX_EXERCISE_COUNT,
  MAX_LINE_COUNT,
  MIN_DURATION_SECONDS,
  MIN_EXERCISE_COUNT,
  MIN_LINE_COUNT,
  type CodeDifficulty,
  type CodePracticeConfig,
  type CodeTestFormat,
  type TabBehavior,
} from '../../core/index.ts';
import type { CodeIndentStyle } from '../../content/code/types.ts';

export interface CodeFormatOption {
  readonly id: CodeTestFormat;
  readonly label: string;
  readonly tooltip: string;
}

export interface CodeDifficultyOption {
  readonly id: CodeDifficulty;
  readonly label: string;
  readonly accent: string;
  readonly accentSoft: string;
  readonly accentEdge: string;
}

export const CODE_FORMAT_OPTIONS: readonly CodeFormatOption[] = [
  {
    id: 'completion',
    label: 'Complete',
    tooltip: 'Finish the selected code exercise from start to end',
  },
  { id: 'time', label: 'Time', tooltip: 'Type code until the countdown reaches zero' },
  {
    id: 'exercises',
    label: 'Exercises',
    tooltip: 'Complete a fixed number of code exercises in one session',
  },
  { id: 'lines', label: 'Lines', tooltip: 'Type a fixed number of lines of code' },
  { id: 'zen', label: 'Zen', tooltip: 'Untimed free typing with no preset target' },
];

export const CODE_DIFFICULTY_OPTIONS: readonly CodeDifficultyOption[] = [
  {
    id: 'beginner',
    label: 'Beginner',
    accent: 'var(--accent-diff-easy)',
    accentSoft: 'var(--accent-diff-easy-soft)',
    accentEdge: 'var(--accent-diff-easy-edge)',
  },
  {
    id: 'intermediate',
    label: 'Intermediate',
    accent: 'var(--accent-diff-medium)',
    accentSoft: 'var(--accent-diff-medium-soft)',
    accentEdge: 'var(--accent-diff-medium-edge)',
  },
  {
    id: 'advanced',
    label: 'Advanced',
    accent: 'var(--accent-diff-expert)',
    accentSoft: 'var(--accent-diff-expert-soft)',
    accentEdge: 'var(--accent-diff-expert-edge)',
  },
];

export const CODE_DURATION_PRESETS = DURATION_PRESETS_SECONDS;
export const CODE_EXERCISE_PRESETS = [1, 2, 3, 5] as const;
export const CODE_LINE_PRESETS = [10, 20, 40, 80] as const;

export const DEFAULT_CODE_CONFIG: CodePracticeConfig = {
  mode: 'code',
  language: 'python',
  category: 'exercises',
  format: 'completion',
  difficulty: 'beginner',
  // Keep autoIndent off by default so manual typing speed and indentation accuracy are transparent.
  behavior: {
    ...DEFAULT_CODE_BEHAVIOR,
    tabBehavior: 'spaces-4',
    autoIndent: false,
    autoPauseEnabled: DEFAULT_AUTO_PAUSE_ENABLED,
    autoPauseSeconds: DEFAULT_AUTO_PAUSE_SECONDS,
  },
};

export function indentStyleToTabBehavior(style: CodeIndentStyle): TabBehavior {
  if (style === 'tabs') return 'literal';
  if (style === 'spaces-2') return 'spaces-2';
  return 'spaces-4';
}

export function formatIndentLabel(style: CodeIndentStyle): string {
  if (style === 'tabs') return 'Tabs';
  if (style === 'spaces-2') return '2 spaces';
  return '4 spaces';
}

export function formatCodeDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const mins = seconds / 60;
  return Number.isInteger(mins) ? `${mins}m` : `${seconds}s`;
}

export function clampCodeDuration(raw: number): number | null {
  if (!Number.isInteger(raw) || raw < MIN_DURATION_SECONDS || raw > MAX_DURATION_SECONDS) {
    return null;
  }
  return raw;
}

export function clampExerciseCount(raw: number): number | null {
  if (!Number.isInteger(raw) || raw < MIN_EXERCISE_COUNT || raw > MAX_EXERCISE_COUNT) {
    return null;
  }
  return raw;
}

export function clampLineCount(raw: number): number | null {
  if (!Number.isInteger(raw) || raw < MIN_LINE_COUNT || raw > MAX_LINE_COUNT) {
    return null;
  }
  return raw;
}

export function normalizeCodeConfigForChange(
  current: CodePracticeConfig,
  patch: Partial<CodePracticeConfig>
): CodePracticeConfig {
  const next: CodePracticeConfig = {
    ...current,
    ...patch,
    behavior: { ...current.behavior, ...(patch.behavior ?? {}) },
  };

  if (next.format === 'time') {
    next.durationSeconds = patch.durationSeconds ?? current.durationSeconds ?? 60;
    delete next.exerciseCount;
    delete next.lineCount;
  } else if (next.format === 'exercises') {
    next.exerciseCount = patch.exerciseCount ?? current.exerciseCount ?? 3;
    delete next.durationSeconds;
    delete next.lineCount;
  } else if (next.format === 'lines') {
    next.lineCount = patch.lineCount ?? current.lineCount ?? 20;
    delete next.durationSeconds;
    delete next.exerciseCount;
  } else {
    delete next.durationSeconds;
    delete next.exerciseCount;
    delete next.lineCount;
  }

  return next;
}
