import { expect, it } from 'vitest';
import { TypingSessionEngine } from '../../src/core/index.ts';
import { DEFAULT_CODE_CONFIG } from '../../src/features/code-practice/config.ts';
import { computeHistoryStats } from '../../src/features/settings/statistics.ts';
import { buildHistoryRecord } from '../../src/platform/storage/historyDb.ts';
import { validatePreferences } from '../../src/platform/storage/preferences.ts';

function result(autoIndent: boolean, elapsed: number) {
  let now = 0;
  const engine = new TypingSessionEngine({
    config: { ...DEFAULT_CODE_CONFIG, behavior: { ...DEFAULT_CODE_CONFIG.behavior, autoIndent } },
    clock: { now: () => now },
    targetText: 'abc',
  });
  engine.processText('a');
  now = elapsed;
  return buildHistoryRecord(engine.processText('bc').snapshot);
}

it('separates bests by indentation and excludes short sessions from language bests', () => {
  const manual = result(false, 2000);
  const assisted = result(true, 3000);
  const stats = computeHistoryStats([manual, assisted, result(true, 4000), result(false, 50)]);
  expect(stats.personalBests).toEqual([manual, assisted]);
  expect(stats.byLanguage[0]?.bestWpm).toBe(manual.wpm);
});

it('uses safe defaults for malformed preferences and requires boolean history opt-in', () => {
  expect(
    validatePreferences({ historyEnabled: 'true', autoIndent: 0, autoPauseSeconds: -2 })
  ).toMatchObject({ historyEnabled: false, autoIndent: true, autoPauseSeconds: 10 });
});

it('compares only the most recent repeated eligible configuration, oldest first', () => {
  const a = result(true, 1500);
  const rows = Array.from({ length: 6 }, (_, index) => ({ ...a, completedAt: index }));
  const stats = computeHistoryStats([
    ...rows,
    { ...result(false, 2000), completedAt: 9 },
    { ...result(true, 50), completedAt: 10 },
  ]);
  expect(stats.progression.map((row) => row.completedAt)).toEqual([1, 2, 3, 4, 5]);
  expect(
    validatePreferences({ historyEnabled: false, adaptiveHistory: true }).adaptiveHistory
  ).toBe(false);
  expect(validatePreferences({ historyEnabled: true }).adaptiveHistory).toBe(false);
});
