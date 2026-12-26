import { expect, it } from 'vitest';
import { TypingSessionEngine, type PracticeConfig } from '../../src/core/index.ts';
import { DEFAULT_CODE_CONFIG } from '../../src/features/code-practice/config.ts';
import { DEFAULT_TEXT_CONFIG } from '../../src/features/text-practice/config.ts';
import { buildHistoryRecord } from '../../src/platform/storage/historyDb.ts';
import { DEFAULT_PREFERENCES } from '../../src/platform/storage/preferences.ts';
import {
  buildBackupPayload,
  prepareBackupFiles,
  validateBackupText,
  MAX_BACKUP_BYTES,
} from '../../src/platform/storage/backup.ts';

function sample(config: PracticeConfig) {
  let now = 0;
  const engine = new TypingSessionEngine({
    config,
    targetText: 'example',
    clock: { now: () => now },
  });
  engine.processText('e');
  now = 1.25;
  return buildHistoryRecord(engine.processText('xample').snapshot);
}
const code = sample(DEFAULT_CODE_CONFIG);
const text = sample(DEFAULT_TEXT_CONFIG);
const payload = buildBackupPayload(
  { ...DEFAULT_PREFERENCES, historyEnabled: true, adaptiveHistory: true },
  [text, code]
);
const parse = (data: unknown) => validateBackupText(JSON.stringify(data));

it('round trips real high-speed summaries and strips consent even from legacy v1 backups', () => {
  expect(payload.preferences).not.toHaveProperty('historyEnabled');
  const result = parse({
    ...payload,
    preferences: { ...payload.preferences, historyEnabled: true, adaptiveHistory: true },
    history: [text, code, code],
  });
  expect(result).toEqual({
    ok: true,
    history: [text, code],
    preferences: payload.preferences,
    duplicates: 1,
  });
});

it('rejects malformed or incompatible backups without partial recovery', () => {
  expect(validateBackupText('{').ok).toBe(false);
  expect(validateBackupText('é'.repeat(MAX_BACKUP_BYTES / 2 + 1))).toMatchObject({
    ok: false,
    error: 'Backup exceeds 5 MB.',
  });
  for (const fields of [
    { version: 2 },
    { schema: 'other' },
    { history: null },
    { preferences: {} },
    { exportedAt: 'bad' },
    { history: Array(10001).fill(null) },
  ]) {
    expect(parse({ ...payload, ...fields }).ok).toBe(false);
  }
  for (const change of [
    { accuracy: 110 },
    { wpm: 1 },
    { wasPaused: 'false' },
    { pbKey: text.pbKey },
    { correctChars: -1 },
    { weakChars: [{ char: 'secret', attempts: 1, errors: 1 }] },
    { completedAt: 1e16 },
    { constructIds: ['__proto__'] },
  ]) {
    expect(parse({ ...payload, history: [text, { ...code, ...change }] }).ok).toBe(false);
  }
  expect(parse({ ...payload, history: [code, { ...code, accuracy: 25 }] }).ok).toBe(false);
});

it('discards extra fields and prevents private content or ineligible bests from being restored', () => {
  const custom = sample({ ...DEFAULT_CODE_CONFIG, category: 'custom' });
  const result = parse({
    ...payload,
    history: [
      { ...custom, personalBestEligible: true, raw: 'secret', weakChars: [{ char: 'secret' }] },
    ],
  });
  expect(result).toMatchObject({
    ok: true,
    history: [{ weakChars: [], personalBestEligible: false }],
  });
  expect(JSON.stringify(result)).not.toContain('secret');
});

it('splits large exports into independently restorable files without dropping sessions', async () => {
  const rows = Array.from({ length: 10001 }, (_, i) => ({ ...code, id: String(i) }));
  const parts = prepareBackupFiles(DEFAULT_PREFERENCES, rows);
  expect(parts.length).toBeGreaterThan(1);
  const ids: string[] = [];
  for (const part of parts) {
    expect(part.size).toBeLessThanOrEqual(MAX_BACKUP_BYTES);
    const result = validateBackupText(await part.text());
    if (!result.ok) throw new Error(result.error);
    ids.push(...result.history.map((row) => row.id));
  }
  expect(ids).toEqual(rows.map((row) => row.id));
});
