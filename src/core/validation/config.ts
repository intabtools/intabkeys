export type PracticeMode = 'text' | 'code';

export type TextTestFormat = 'time' | 'words' | 'completion' | 'zen' | 'exam';
export type CodeTestFormat = 'time' | 'exercises' | 'lines' | 'completion' | 'zen';
export type TestFormat = TextTestFormat | CodeTestFormat;

export type TextDifficulty = 'easy' | 'normal' | 'hard' | 'expert';
export type CodeDifficulty = 'beginner' | 'intermediate' | 'advanced';

export type ErrorBehavior = 'continue' | 'stop';
export type BackspaceMode = 'allowed' | 'current-word' | 'disabled';
export type TabBehavior = 'literal' | 'spaces-2' | 'spaces-4' | 'ignore';
export type AutoPauseThresholdSeconds = 5 | 10 | 15 | 30 | 60;

export const AUTO_PAUSE_THRESHOLDS_SECONDS: readonly AutoPauseThresholdSeconds[] = [
  5, 10, 15, 30, 60,
] as const;
export const DEFAULT_AUTO_PAUSE_ENABLED = true;
export const DEFAULT_AUTO_PAUSE_SECONDS: AutoPauseThresholdSeconds = 10;

export interface TypingBehaviorConfig {
  errorBehavior: ErrorBehavior;
  backspaceMode: BackspaceMode;
  tabBehavior: TabBehavior;
  autoIndent: boolean;
  autoPauseEnabled?: boolean;
  autoPauseSeconds?: AutoPauseThresholdSeconds;
}

export interface TextPracticeConfig {
  mode: 'text';
  language: string;
  category: string;
  format: TextTestFormat;
  durationSeconds?: number;
  wordCount?: number;
  difficulty: TextDifficulty;
  includeNumbers: boolean;
  includePunctuation: boolean;
  includeSymbols: boolean;
  includeCapitalization?: boolean;
  behavior: TypingBehaviorConfig;
}

export interface CodePracticeConfig {
  mode: 'code';
  language: string;
  category: string;
  format: CodeTestFormat;
  durationSeconds?: number;
  exerciseCount?: number;
  lineCount?: number;
  difficulty: CodeDifficulty;
  behavior: TypingBehaviorConfig;
}

export type PracticeConfig = TextPracticeConfig | CodePracticeConfig;

export interface ConfigValidationError {
  field: string;
  message: string;
}

export type ConfigValidationResult =
  { ok: true; value: PracticeConfig } | { ok: false; errors: ConfigValidationError[] };

export const DURATION_PRESETS_SECONDS = [15, 30, 60, 120, 180, 300, 600] as const;
export const WORD_COUNT_PRESETS = [10, 25, 50, 100, 200] as const;

export const MIN_DURATION_SECONDS = 10;
export const MAX_DURATION_SECONDS = 3600;
export const MIN_WORD_COUNT = 5;
export const MAX_WORD_COUNT = 1000;
export const MIN_EXERCISE_COUNT = 1;
export const MAX_EXERCISE_COUNT = 100;
export const MIN_LINE_COUNT = 1;
export const MAX_LINE_COUNT = 500;

const TEXT_FORMATS: ReadonlySet<string> = new Set(['time', 'words', 'completion', 'zen', 'exam']);
const CODE_FORMATS: ReadonlySet<string> = new Set([
  'time',
  'exercises',
  'lines',
  'completion',
  'zen',
]);
const TEXT_DIFFICULTIES: ReadonlySet<string> = new Set(['easy', 'normal', 'hard', 'expert']);
const CODE_DIFFICULTIES: ReadonlySet<string> = new Set(['beginner', 'intermediate', 'advanced']);
const ERROR_BEHAVIORS: ReadonlySet<string> = new Set(['continue', 'stop']);
const BACKSPACE_MODES: ReadonlySet<string> = new Set(['allowed', 'current-word', 'disabled']);
const TAB_BEHAVIORS: ReadonlySet<string> = new Set(['literal', 'spaces-2', 'spaces-4', 'ignore']);
const AUTO_PAUSE_SET: ReadonlySet<number> = new Set(AUTO_PAUSE_THRESHOLDS_SECONDS);

export const DEFAULT_TEXT_BEHAVIOR: Readonly<TypingBehaviorConfig> = Object.freeze({
  errorBehavior: 'continue',
  backspaceMode: 'allowed',
  tabBehavior: 'ignore',
  autoIndent: false,
});

export const DEFAULT_CODE_BEHAVIOR: Readonly<TypingBehaviorConfig> = Object.freeze({
  errorBehavior: 'continue',
  backspaceMode: 'allowed',
  tabBehavior: 'spaces-2',
  autoIndent: true,
});

function validatePositiveIntRange(
  value: unknown,
  field: string,
  min: number,
  max: number,
  errors: ConfigValidationError[]
): void {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    errors.push({
      field,
      message: `${field} must be an integer between ${min} and ${max}.`,
    });
  }
}

function validateNonEmptyId(value: unknown, field: string, errors: ConfigValidationError[]): void {
  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push({ field, message: `${field} must be a non-empty identifier.` });
  }
}

function validateBehavior(
  behavior: unknown,
  errors: ConfigValidationError[]
): TypingBehaviorConfig | null {
  if (typeof behavior !== 'object' || behavior === null) {
    errors.push({ field: 'behavior', message: 'behavior must be an object.' });
    return null;
  }
  const b = behavior as Record<string, unknown>;
  if (typeof b.errorBehavior !== 'string' || !ERROR_BEHAVIORS.has(b.errorBehavior)) {
    errors.push({ field: 'behavior.errorBehavior', message: 'Invalid errorBehavior.' });
  }
  if (typeof b.backspaceMode !== 'string' || !BACKSPACE_MODES.has(b.backspaceMode)) {
    errors.push({ field: 'behavior.backspaceMode', message: 'Invalid backspaceMode.' });
  }
  if (typeof b.tabBehavior !== 'string' || !TAB_BEHAVIORS.has(b.tabBehavior)) {
    errors.push({ field: 'behavior.tabBehavior', message: 'Invalid tabBehavior.' });
  }
  if (typeof b.autoIndent !== 'boolean') {
    errors.push({ field: 'behavior.autoIndent', message: 'autoIndent must be a boolean.' });
  }
  if (b.autoPauseEnabled !== undefined && typeof b.autoPauseEnabled !== 'boolean') {
    errors.push({
      field: 'behavior.autoPauseEnabled',
      message: 'autoPauseEnabled must be a boolean.',
    });
  }
  if (
    b.autoPauseSeconds !== undefined &&
    (typeof b.autoPauseSeconds !== 'number' || !AUTO_PAUSE_SET.has(b.autoPauseSeconds))
  ) {
    errors.push({
      field: 'behavior.autoPauseSeconds',
      message: 'autoPauseSeconds must be one of 5, 10, 15, 30, or 60.',
    });
  }
  if (errors.length > 0) return null;
  return {
    errorBehavior: b.errorBehavior as ErrorBehavior,
    backspaceMode: b.backspaceMode as BackspaceMode,
    tabBehavior: b.tabBehavior as TabBehavior,
    autoIndent: b.autoIndent as boolean,
    ...(b.autoPauseEnabled !== undefined
      ? { autoPauseEnabled: b.autoPauseEnabled as boolean }
      : {}),
    ...(b.autoPauseSeconds !== undefined
      ? { autoPauseSeconds: b.autoPauseSeconds as AutoPauseThresholdSeconds }
      : {}),
  };
}

export function validatePracticeConfig(input: unknown): ConfigValidationResult {
  const errors: ConfigValidationError[] = [];
  if (typeof input !== 'object' || input === null) {
    return {
      ok: false,
      errors: [{ field: 'config', message: 'Configuration must be an object.' }],
    };
  }

  const raw = input as Record<string, unknown>;
  validateNonEmptyId(raw.language, 'language', errors);
  validateNonEmptyId(raw.category, 'category', errors);
  const behavior = validateBehavior(raw.behavior, errors);

  if (raw.mode === 'text') {
    if (typeof raw.format !== 'string' || !TEXT_FORMATS.has(raw.format)) {
      errors.push({ field: 'format', message: 'Invalid format for text mode.' });
    }
    if (typeof raw.difficulty !== 'string' || !TEXT_DIFFICULTIES.has(raw.difficulty)) {
      errors.push({ field: 'difficulty', message: 'Invalid difficulty for text mode.' });
    }
    if (raw.format === 'time' || raw.format === 'exam') {
      validatePositiveIntRange(
        raw.durationSeconds,
        'durationSeconds',
        MIN_DURATION_SECONDS,
        MAX_DURATION_SECONDS,
        errors
      );
    } else if (raw.durationSeconds !== undefined) {
      errors.push({
        field: 'durationSeconds',
        message: 'durationSeconds is only valid for time or exam formats.',
      });
    }
    if (raw.format === 'words') {
      validatePositiveIntRange(raw.wordCount, 'wordCount', MIN_WORD_COUNT, MAX_WORD_COUNT, errors);
    } else if (raw.wordCount !== undefined) {
      errors.push({ field: 'wordCount', message: 'wordCount is only valid for words format.' });
    }
    for (const flag of ['includeNumbers', 'includePunctuation', 'includeSymbols'] as const) {
      if (typeof raw[flag] !== 'boolean') {
        errors.push({ field: flag, message: `${flag} must be a boolean.` });
      }
    }
    if (raw.includeCapitalization !== undefined && typeof raw.includeCapitalization !== 'boolean') {
      errors.push({
        field: 'includeCapitalization',
        message: 'includeCapitalization must be a boolean.',
      });
    }

    if (errors.length > 0 || !behavior) {
      return { ok: false, errors };
    }

    const normalized: TextPracticeConfig = {
      mode: 'text',
      language: (raw.language as string).trim(),
      category: (raw.category as string).trim(),
      format: raw.format as TextTestFormat,
      difficulty: raw.difficulty as TextDifficulty,
      includeNumbers: raw.includeNumbers as boolean,
      includePunctuation: raw.includePunctuation as boolean,
      includeSymbols: raw.includeSymbols as boolean,
      includeCapitalization: Boolean(raw.includeCapitalization),
      behavior,
    };
    if (normalized.format === 'time' || normalized.format === 'exam') {
      normalized.durationSeconds = raw.durationSeconds as number;
    }
    if (normalized.format === 'words') {
      normalized.wordCount = raw.wordCount as number;
    }
    return { ok: true, value: normalized };
  }

  if (raw.mode === 'code') {
    if (typeof raw.format !== 'string' || !CODE_FORMATS.has(raw.format)) {
      errors.push({ field: 'format', message: 'Invalid format for code mode.' });
    }
    if (typeof raw.difficulty !== 'string' || !CODE_DIFFICULTIES.has(raw.difficulty)) {
      errors.push({ field: 'difficulty', message: 'Invalid difficulty for code mode.' });
    }
    if (raw.format === 'time') {
      validatePositiveIntRange(
        raw.durationSeconds,
        'durationSeconds',
        MIN_DURATION_SECONDS,
        MAX_DURATION_SECONDS,
        errors
      );
    } else if (raw.durationSeconds !== undefined) {
      errors.push({
        field: 'durationSeconds',
        message: 'durationSeconds is only valid for time format in code mode.',
      });
    }
    if (raw.format === 'exercises') {
      validatePositiveIntRange(
        raw.exerciseCount,
        'exerciseCount',
        MIN_EXERCISE_COUNT,
        MAX_EXERCISE_COUNT,
        errors
      );
    } else if (raw.exerciseCount !== undefined) {
      errors.push({
        field: 'exerciseCount',
        message: 'exerciseCount is only valid for exercises format.',
      });
    }
    if (raw.format === 'lines') {
      validatePositiveIntRange(raw.lineCount, 'lineCount', MIN_LINE_COUNT, MAX_LINE_COUNT, errors);
    } else if (raw.lineCount !== undefined) {
      errors.push({ field: 'lineCount', message: 'lineCount is only valid for lines format.' });
    }

    if (errors.length > 0 || !behavior) {
      return { ok: false, errors };
    }

    const normalized: CodePracticeConfig = {
      mode: 'code',
      language: (raw.language as string).trim(),
      category: (raw.category as string).trim(),
      format: raw.format as CodeTestFormat,
      difficulty: raw.difficulty as CodeDifficulty,
      behavior,
    };
    if (normalized.format === 'time') {
      normalized.durationSeconds = raw.durationSeconds as number;
    }
    if (normalized.format === 'exercises') {
      normalized.exerciseCount = raw.exerciseCount as number;
    }
    if (normalized.format === 'lines') {
      normalized.lineCount = raw.lineCount as number;
    }
    return { ok: true, value: normalized };
  }

  errors.push({ field: 'mode', message: 'mode must be "text" or "code".' });
  return { ok: false, errors };
}

export function isPauseAllowed(format: TestFormat): boolean {
  return format !== 'time' && format !== 'exam';
}

export function getTimeLimitMs(config: PracticeConfig): number | null {
  if ((config.format === 'time' || config.format === 'exam') && config.durationSeconds) {
    return config.durationSeconds * 1000;
  }
  return null;
}

/** Returns the effective inactivity auto-pause threshold in ms, or null if ineligible/disabled. */
export function getAutoPauseThresholdMs(config: PracticeConfig): number | null {
  if (!isPauseAllowed(config.format)) {
    return null;
  }
  if (config.behavior.autoPauseEnabled !== true) {
    return null;
  }
  const seconds = config.behavior.autoPauseSeconds ?? DEFAULT_AUTO_PAUSE_SECONDS;
  return seconds * 1000;
}

/** Deterministic canonical key used to keep personal-best comparisons fair and compatible. */
export function getPersonalBestKey(config: PracticeConfig): string {
  const b = config.behavior;
  const behaviorPart = `err=${b.errorBehavior}|bs=${b.backspaceMode}|tab=${b.tabBehavior}|ai=${b.autoIndent ? 1 : 0}`;
  const lang = config.language.trim().toLowerCase();
  const cat = config.category.trim().toLowerCase();

  if (config.mode === 'text') {
    const target =
      config.format === 'time' || config.format === 'exam'
        ? `dur=${config.durationSeconds ?? 0}`
        : config.format === 'words'
          ? `wc=${config.wordCount ?? 0}`
          : 'target=none';
    const toggles = `n=${config.includeNumbers ? 1 : 0}|p=${config.includePunctuation ? 1 : 0}|s=${config.includeSymbols ? 1 : 0}|c=${config.includeCapitalization ? 1 : 0}`;
    return `v1|text|${lang}|${cat}|${config.format}|${target}|${config.difficulty}|${toggles}|${behaviorPart}`;
  }

  const target =
    config.format === 'time'
      ? `dur=${config.durationSeconds ?? 0}`
      : config.format === 'exercises'
        ? `ex=${config.exerciseCount ?? 0}`
        : config.format === 'lines'
          ? `ln=${config.lineCount ?? 0}`
          : 'target=none';
  return `v1|code|${lang}|${cat}|${config.format}|${target}|${config.difficulty}|${behaviorPart}`;
}

export function isPersonalBestEligible(
  config: PracticeConfig,
  result: {
    status: string;
    isTooShort: boolean;
    wasPaused: boolean;
  }
): boolean {
  if (result.status !== 'completed') return false;
  if (result.isTooShort) return false;
  if (result.wasPaused) return false;
  if (config.format === 'zen') return false;
  if (config.category.trim().toLowerCase() === 'custom') return false;
  return true;
}
