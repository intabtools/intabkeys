import { describe, expect, it } from 'vitest';
import {
  calculateConsistency,
  computeScoringMetrics,
  getWeakCharacters,
  roundForDisplay,
  type ScoringCounters,
} from '../../../src/core/index.ts';

function makeCounters(overrides: Partial<ScoringCounters> = {}): ScoringCounters {
  return {
    correctChars: 0,
    incorrectChars: 0,
    extraChars: 0,
    uncorrectedErrors: 0,
    correctedErrors: 0,
    assistedChars: 0,
    totalManualInserted: 0,
    correctManualAttempts: 0,
    incorrectManualAttempts: 0,
    totalManualAttempts: 0,
    symbolAttempts: 0,
    symbolCorrectAttempts: 0,
    ...overrides,
  };
}

describe('scoring metrics', () => {
  it('computes WPM, Raw WPM, CPM, Accuracy, and Symbol Accuracy exactly', () => {
    const metrics = computeScoringMetrics(
      makeCounters({
        correctChars: 250,
        incorrectChars: 5,
        extraChars: 0,
        uncorrectedErrors: 5,
        correctedErrors: 10,
        assistedChars: 40,
        totalManualInserted: 265,
        correctManualAttempts: 250,
        incorrectManualAttempts: 15,
        totalManualAttempts: 265,
        symbolAttempts: 20,
        symbolCorrectAttempts: 18,
      }),
      60_000,
      [5, 5, 5, 5]
    );

    // 250 / 5 / 1 min = 50 WPM (uncorrected errors not subtracted twice)
    expect(metrics.wpm).toBeCloseTo(50, 10);
    // 265 / 5 / 1 min = 53 Raw WPM (assistedChars excluded)
    expect(metrics.rawWpm).toBeCloseTo(53, 10);
    expect(metrics.cpm).toBeCloseTo(250, 10);
    expect(metrics.accuracy).toBeCloseTo((250 / 265) * 100, 10);
    expect(metrics.symbolAccuracy).toBeCloseTo(90, 10);
    expect(metrics.consistency).toBeCloseTo(100, 10);
    expect(metrics.isTooShort).toBe(false);
  });

  it('guards against zero denominators, empty sessions, and short durations', () => {
    const empty = computeScoringMetrics(makeCounters(), 0, []);
    expect(empty.wpm).toBe(0);
    expect(empty.rawWpm).toBe(0);
    expect(empty.cpm).toBe(0);
    expect(empty.accuracy).toBe(0);
    expect(empty.symbolAccuracy).toBeNull();
    expect(empty.consistency).toBeNull();
    expect(empty.isTooShort).toBe(true);

    const shortSession = computeScoringMetrics(
      makeCounters({
        correctChars: 5,
        totalManualInserted: 5,
        correctManualAttempts: 5,
        totalManualAttempts: 5,
      }),
      500,
      [5]
    );
    expect(Number.isFinite(shortSession.wpm)).toBe(true);
    expect(shortSession.isTooShort).toBe(true);
    expect(shortSession.consistency).toBeNull();
  });

  it('computes consistency bounded within [0, 100]', () => {
    expect(calculateConsistency([])).toBeNull();
    expect(calculateConsistency([10])).toBeNull();
    expect(calculateConsistency([0, 0, 0])).toBeNull();
    expect(calculateConsistency([6, 6, 6, 6])).toBeCloseTo(100, 10);
    const variable = calculateConsistency([1, 10, 1, 10]);
    expect(variable).not.toBeNull();
    expect(variable as number).toBeGreaterThanOrEqual(0);
    expect(variable as number).toBeLessThan(100);
    // Extreme burst should clamp at 0, never negative
    expect(calculateConsistency([0, 0, 0, 100])).toBe(0);
  });

  it('sorts weak characters and rounds strictly for display', () => {
    const weak = getWeakCharacters(
      {
        a: { attempts: 10, errors: 1 },
        '{': { attempts: 4, errors: 2 },
        ';': { attempts: 5, errors: 5 },
        x: { attempts: 1, errors: 1 }, // below minAttempts=2
      },
      2
    );
    expect(weak.map((e) => e.char)).toEqual([';', '{', 'a']);
    expect(roundForDisplay(52.46, 0)).toBe(52);
    expect(roundForDisplay(98.456, 1)).toBe(98.5);
    expect(roundForDisplay(Number.NaN, 1)).toBe(0);
  });
});
