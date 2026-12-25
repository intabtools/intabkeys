import type { ScoringCounters, ScoringMetrics, WeakCharEntry } from '../typing/types.ts';

export const MIN_SCORABLE_DURATION_MS = 1000;
export const CHARS_PER_WORD = 5;
export const MAX_CONSISTENCY_BUCKETS = 3600;

export function calculateConsistency(secondBuckets: readonly number[]): number | null {
  if (secondBuckets.length < 2) {
    return null;
  }

  let count = 0;
  let sum = 0;
  for (let i = 0; i < secondBuckets.length; i += 1) {
    const val = secondBuckets[i] ?? 0;
    sum += val;
    count += 1;
  }

  const mean = sum / count;
  if (mean <= 0) {
    return null;
  }

  let varianceSum = 0;
  for (let i = 0; i < secondBuckets.length; i += 1) {
    const diff = (secondBuckets[i] ?? 0) - mean;
    varianceSum += diff * diff;
  }

  const stdDev = Math.sqrt(varianceSum / count);
  const raw = 100 * (1 - stdDev / mean);
  return Math.max(0, Math.min(100, raw));
}

export function computeScoringMetrics(
  counters: ScoringCounters,
  activeElapsedMs: number,
  secondBuckets: readonly number[]
): ScoringMetrics {
  const safeElapsedMs = Number.isFinite(activeElapsedMs) ? Math.max(0, activeElapsedMs) : 0;
  const activeMinutes = safeElapsedMs / 60_000;

  const wpm = activeMinutes > 0 ? counters.correctChars / CHARS_PER_WORD / activeMinutes : 0;
  const rawWpm =
    activeMinutes > 0 ? counters.totalManualInserted / CHARS_PER_WORD / activeMinutes : 0;
  const cpm = activeMinutes > 0 ? counters.correctChars / activeMinutes : 0;

  const accuracy =
    counters.totalManualAttempts > 0
      ? (counters.correctManualAttempts / counters.totalManualAttempts) * 100
      : 0;

  const symbolAccuracy =
    counters.symbolAttempts > 0
      ? (counters.symbolCorrectAttempts / counters.symbolAttempts) * 100
      : null;

  const consistency = calculateConsistency(secondBuckets);
  const isTooShort = safeElapsedMs < MIN_SCORABLE_DURATION_MS || counters.totalManualAttempts === 0;

  return Object.freeze({
    wpm,
    rawWpm,
    cpm,
    accuracy,
    symbolAccuracy,
    consistency,
    activeElapsedMs: safeElapsedMs,
    isTooShort,
    counters: Object.freeze({ ...counters }),
  });
}

export function getWeakCharacters(
  charStats: Readonly<Record<string, { readonly attempts: number; readonly errors: number }>>,
  minAttempts = 2
): WeakCharEntry[] {
  const entries: WeakCharEntry[] = [];
  for (const [char, stat] of Object.entries(charStats)) {
    if (stat.attempts < minAttempts || stat.errors <= 0) continue;
    entries.push({
      char,
      attempts: stat.attempts,
      errors: stat.errors,
      errorRate: stat.errors / stat.attempts,
    });
  }
  entries.sort((a, b) => {
    if (b.errorRate !== a.errorRate) return b.errorRate - a.errorRate;
    if (b.errors !== a.errors) return b.errors - a.errors;
    return a.char.localeCompare(b.char);
  });
  return entries;
}

/** Rounds a floating-point metric strictly for UI presentation. */
export function roundForDisplay(value: number, decimals = 0): number {
  if (!Number.isFinite(value)) return 0;
  const factor = 10 ** Math.max(0, Math.floor(decimals));
  return Math.round(value * factor) / factor;
}
