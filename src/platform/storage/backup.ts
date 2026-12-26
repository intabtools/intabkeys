import {
  getPersonalBestKey,
  isPersonalBestEligible,
  MIN_SCORABLE_DURATION_MS,
  splitGraphemes,
  validatePracticeConfig,
} from '../../core/index.ts';
import { getHumanLanguage } from '../../content/registry.ts';
import { getCodeLanguageMeta } from '../../content/code/meta.ts';
import { getConstructsForLanguage } from '../../content/code/constructRegistry.ts';
import type { HistoryRecord, WeakCharSummary } from './historyDb.ts';
import { validatePreferences, type AppPreferences } from './preferences.ts';

export const BACKUP_SCHEMA = 'intabkeys-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
export const MAX_IMPORT_RECORDS = 10_000;

export type BackupSettings = Omit<AppPreferences, 'historyEnabled' | 'adaptiveHistory'>;
export type BackupValidationResult =
  | { ok: false; error: string }
  | { ok: true; preferences: BackupSettings; history: HistoryRecord[]; duplicates: number };

function settingsOnly(raw: unknown): BackupSettings {
  const {
    autoIndent,
    autoPauseEnabled,
    autoPauseSeconds,
    errorBehavior,
    backspaceMode,
    typingFontSize,
    caretStyle,
    reducedMotion,
  } = validatePreferences(raw);
  return {
    autoIndent,
    autoPauseEnabled,
    autoPauseSeconds,
    errorBehavior,
    backspaceMode,
    typingFontSize,
    caretStyle,
    reducedMotion,
  };
}

function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}
function metric(value: unknown, max = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === 'number' && value >= 0 && value <= max;
}

// Reconstruct the original config and require an exact canonical key before grouping scores.
function parseConfig(r: Record<string, unknown>) {
  if (typeof r.pbKey !== 'string' || r.pbKey.length > 256 || typeof r.language !== 'string')
    return null;
  if (r.mode === 'text') {
    if (!getHumanLanguage(r.language)?.categories.some((category) => category === r.category))
      return null;
  } else if (r.mode === 'code') {
    if (r.language !== 'mixed' && !getCodeLanguageMeta(r.language)) return null;
    if (!['custom', 'exercises', 'symbols'].some((category) => category === r.category))
      return null;
  } else return null;
  const fields = new URLSearchParams(r.pbKey.split('|').slice(5).join('&'));
  const number = (key: string) => (fields.has(key) ? Number(fields.get(key)) : undefined);
  const parsed = validatePracticeConfig({
    mode: r.mode,
    language: r.language,
    category: r.category,
    format: r.format,
    difficulty: r.difficulty,
    durationSeconds: number('dur'),
    wordCount: number('wc'),
    lineCount: number('ln'),
    exerciseCount: number('ex'),
    includeNumbers: number('n') === 1,
    includeSymbols: number('s') === 1,
    includePunctuation: number('p') === 1,
    includeCapitalization: number('c') === 1,
    behavior: {
      errorBehavior: fields.get('err'),
      backspaceMode: fields.get('bs'),
      tabBehavior: fields.get('tab'),
      autoIndent: number('ai') === 1,
    },
  });
  return parsed.ok && getPersonalBestKey(parsed.value) === r.pbKey ? parsed.value : null;
}

function sanitizeRecord(r: unknown): HistoryRecord | null {
  if (!object(r)) return null;
  const config = parseConfig(r);
  if (
    !config ||
    typeof r.id !== 'string' ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(r.id) ||
    !count(r.completedAt) ||
    r.completedAt > 8.64e15 ||
    typeof r.wasPaused !== 'boolean' ||
    typeof r.wasAutoPaused !== 'boolean' ||
    (r.wasAutoPaused && !r.wasPaused) ||
    typeof r.personalBestEligible !== 'boolean' ||
    !metric(r.activeElapsedMs) ||
    !metric(r.wpm) ||
    !metric(r.rawWpm) ||
    !metric(r.cpm) ||
    !metric(r.accuracy, 100) ||
    !(r.consistency === null || metric(r.consistency, 100)) ||
    !(r.symbolAccuracy === null || metric(r.symbolAccuracy, 100)) ||
    !count(r.correctChars) ||
    !count(r.incorrectChars) ||
    !count(r.correctedErrors) ||
    !count(r.extraChars) ||
    !count(r.assistedChars) ||
    !Array.isArray(r.weakChars) ||
    r.weakChars.length > 8
  )
    return null;
  const minutes = r.activeElapsedMs / 60000;
  const expected = minutes > 0 ? r.correctChars / minutes : 0;
  if (
    !Number.isFinite(expected) ||
    Math.abs(expected - r.cpm) > 1e-6 ||
    (minutes > 0 ? r.correctChars / 5 / minutes : 0) !== r.wpm ||
    r.rawWpm < r.wpm
  )
    return null;
  const weakChars: WeakCharSummary[] = [];
  const privateInput =
    config.category === 'custom' || config.format === 'zen' || config.category === 'weak-keys';
  if (!privateInput)
    for (const entry of r.weakChars) {
      if (
        !object(entry) ||
        typeof entry.char !== 'string' ||
        entry.char.length > 64 ||
        splitGraphemes(entry.char).length !== 1 ||
        !count(entry.attempts) ||
        !entry.attempts ||
        !count(entry.errors) ||
        entry.errors > entry.attempts
      )
        return null;
      weakChars.push({
        char: entry.char,
        attempts: entry.attempts,
        errors: entry.errors,
        errorRate: entry.errors / entry.attempts,
      });
    }
  const lang = getCodeLanguageMeta(config.language);
  const constructIds: string[] = [];
  if (r.constructIds !== undefined) {
    if (!Array.isArray(r.constructIds) || r.constructIds.length > 64) return null;
    if (lang && !privateInput) {
      const allowed = getConstructsForLanguage(lang.id);
      for (const id of r.constructIds) {
        if (typeof id !== 'string' || !allowed.some((c) => c.id === id)) return null;
        if (!constructIds.includes(id)) constructIds.push(id);
      }
    }
  }
  return {
    id: r.id,
    completedAt: r.completedAt,
    mode: config.mode,
    language: config.language,
    category: config.category,
    format: config.format,
    difficulty: config.difficulty,
    pbKey: getPersonalBestKey(config),
    personalBestEligible:
      r.personalBestEligible &&
      isPersonalBestEligible(config, {
        status: 'completed',
        isTooShort: r.activeElapsedMs < MIN_SCORABLE_DURATION_MS,
        wasPaused: r.wasPaused,
      }),
    wpm: r.wpm,
    rawWpm: r.rawWpm,
    cpm: r.cpm,
    accuracy: r.accuracy,
    consistency: r.consistency,
    symbolAccuracy: r.symbolAccuracy,
    activeElapsedMs: r.activeElapsedMs,
    correctChars: r.correctChars,
    incorrectChars: r.incorrectChars,
    extraChars: r.extraChars,
    correctedErrors: r.correctedErrors,
    assistedChars: r.assistedChars,
    wasPaused: r.wasPaused,
    wasAutoPaused: r.wasAutoPaused,
    weakChars,
    ...(constructIds.length ? { constructIds } : {}),
  };
}

export function validateBackupText(text: string): BackupValidationResult {
  if (text.length > MAX_BACKUP_BYTES || new TextEncoder().encode(text).length > MAX_BACKUP_BYTES)
    return { ok: false, error: 'Backup exceeds 5 MB.' };
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Backup is not valid JSON.' };
  }
  if (!object(data) || data.schema !== BACKUP_SCHEMA || data.version !== BACKUP_VERSION)
    return { ok: false, error: 'Unsupported backup format or version.' };
  if (
    typeof data.exportedAt !== 'string' ||
    !Number.isFinite(Date.parse(data.exportedAt)) ||
    !object(data.preferences) ||
    !Array.isArray(data.history)
  )
    return { ok: false, error: 'Missing or invalid backup fields.' };
  const preferences = settingsOnly(data.preferences);
  for (const [key, value] of Object.entries(preferences)) {
    if (data.preferences[key] !== value)
      return { ok: false, error: 'Invalid typing or appearance settings.' };
  }
  if (data.history.length > MAX_IMPORT_RECORDS)
    return { ok: false, error: 'Backup exceeds 10,000 sessions.' };
  const rows = new Map<string, HistoryRecord>();
  for (const raw of data.history) {
    const record = sanitizeRecord(raw);
    if (!record) return { ok: false, error: 'Invalid session summary. No data was imported.' };
    const prior = rows.get(record.id);
    if (prior && JSON.stringify(prior) !== JSON.stringify(record))
      return { ok: false, error: 'Conflicting session IDs in backup.' };
    rows.set(record.id, record);
  }
  return {
    ok: true,
    preferences,
    history: [...rows.values()],
    duplicates: data.history.length - rows.size,
  };
}

export async function readBackup(file: File): Promise<BackupValidationResult> {
  if (file.size > MAX_BACKUP_BYTES) return { ok: false, error: 'Backup exceeds 5 MB.' };
  try {
    return validateBackupText(
      new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
    );
  } catch {
    return { ok: false, error: 'Could not read this file as UTF-8.' };
  }
}

export function buildBackupPayload(preferences: AppPreferences, history: readonly HistoryRecord[]) {
  return {
    schema: BACKUP_SCHEMA,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    preferences: settingsOnly(preferences),
    history,
  };
}

// Keep every downloaded part independently restorable within the same import limits.
export function prepareBackupFiles(
  preferences: AppPreferences,
  history: readonly HistoryRecord[]
): File[] {
  const payload = buildBackupPayload(preferences, []);
  const encoder = new TextEncoder();
  const overhead = encoder.encode(JSON.stringify(payload)).length;
  const files: File[] = [];
  let bytes = overhead;
  let rows: HistoryRecord[] = [];
  function flush() {
    const name =
      'intabkeys-backup-' + payload.exportedAt.slice(0, 10) + '-' + (files.length + 1) + '.json';
    files.push(
      new File([JSON.stringify({ ...payload, history: rows })], name, { type: 'application/json' })
    );
    rows = [];
    bytes = overhead;
  }
  for (const item of history) {
    const row = sanitizeRecord(item);
    if (!row) throw new Error('Invalid stored session.');
    const size = encoder.encode(JSON.stringify(row)).length + 1;
    if (bytes + size > MAX_BACKUP_BYTES || rows.length === MAX_IMPORT_RECORDS) flush();
    rows.push(row);
    bytes += size;
  }
  flush();
  return files;
}

export function downloadLocalBackup(file: File): boolean {
  try {
    const url = URL.createObjectURL(file);
    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name;
      link.click();
    } finally {
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
    return true;
  } catch {
    return false;
  }
}
