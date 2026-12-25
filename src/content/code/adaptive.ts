import type { WeakCharEntry } from '../../core/index.ts';
import {
  SelectionMemory,
  createSeededRng,
  exactFingerprint,
  shuffledCopy,
  structuralFingerprint,
} from '../selection.ts';
import { getExerciseConstructIds, getLanguageCoverageSpec } from './constructRegistry.ts';
import type { CodeExercise, CodeFocusMode, CodeLanguageId } from './types.ts';

/**
 * Optional read-only history input for future opt-in IndexedDB integration.
 * When persistent history is disabled (default), SessionAdaptiveState operates
 * strictly in memory and never writes to browser storage.
 */
export interface AdaptiveHistoryInput {
  readonly constructCounts: Readonly<Record<string, number>>;
  readonly weakChars: readonly string[];
}

export class SessionAdaptiveState {
  private constructCounts = new Map<string, number>();
  private charStats = new Map<string, { attempts: number; errors: number }>();

  recordExercise(exercise: CodeExercise, weakStats?: readonly WeakCharEntry[]): void {
    for (const cid of getExerciseConstructIds(exercise)) {
      this.constructCounts.set(cid, (this.constructCounts.get(cid) ?? 0) + 1);
    }
    if (weakStats) {
      for (const stat of weakStats) {
        if (!stat.char || stat.char === ' ' || stat.char === '\n' || stat.char === '\t') {
          continue;
        }
        const prev = this.charStats.get(stat.char) ?? { attempts: 0, errors: 0 };
        prev.attempts += stat.attempts;
        prev.errors += stat.errors;
        this.charStats.set(stat.char, prev);
      }
    }
  }

  getConstructCount(constructId: string): number {
    return this.constructCounts.get(constructId) ?? 0;
  }

  getConstructCountsSnapshot(): Record<string, number> {
    const out: Record<string, number> = {};
    for (const [k, v] of this.constructCounts.entries()) {
      out[k] = v;
    }
    return out;
  }

  getWeakChars(limit = 8): string[] {
    const ranked: Array<{ char: string; errorRate: number; errors: number }> = [];
    for (const [char, stat] of this.charStats.entries()) {
      if (stat.errors > 0 && stat.attempts > 0) {
        ranked.push({
          char,
          errorRate: stat.errors / stat.attempts,
          errors: stat.errors,
        });
      }
    }
    ranked.sort((a, b) => b.errorRate - a.errorRate || b.errors - a.errors);
    return ranked.slice(0, limit).map((r) => r.char);
  }

  getUnderpractisedConstructs(language: CodeLanguageId, limit = 3): string[] {
    const spec = getLanguageCoverageSpec(language);
    const ordered = [...spec.constructs].sort(
      (a, b) => (this.constructCounts.get(a.id) ?? 0) - (this.constructCounts.get(b.id) ?? 0)
    );
    return ordered.slice(0, limit).map((c) => c.id);
  }

  toHistoryInput(): AdaptiveHistoryInput {
    return {
      constructCounts: this.getConstructCountsSnapshot(),
      weakChars: this.getWeakChars(),
    };
  }

  reset(): void {
    this.constructCounts.clear();
    this.charStats.clear();
  }
}

export interface AdaptiveSelectionOptions {
  readonly focusMode?: CodeFocusMode;
  readonly topicConstructId?: string | null;
  readonly weakChars?: readonly string[];
  readonly constructCounts?: Readonly<Record<string, number>>;
  readonly excludeId?: string | null;
}

const DEFAULT_HARD_SYMBOLS = ['{', '}', '[', ']', '<', '>', '&', '|', '^', '~', '?', ':', ';'];

function countCharHits(code: string, targets: readonly string[]): number {
  let hits = 0;
  for (const t of targets) {
    if (!t) continue;
    if (code.includes(t)) hits += 1;
  }
  return hits;
}

/**
 * Scores a candidate lower = better choice, balancing repetition avoidance,
 * construct coverage gaps, requested topic focus, and weak-character density.
 */
export function scoreCodeCandidate(
  exercise: CodeExercise,
  memory: SelectionMemory,
  options: AdaptiveSelectionOptions
): number {
  const focusMode: CodeFocusMode = options.focusMode ?? 'mixed';
  const exact = exactFingerprint(exercise.code);
  const struct = structuralFingerprint(exercise.code);
  const family = exercise.generatorFamily ?? `${exercise.language}:${exercise.category}`;
  const constructs = getExerciseConstructIds(exercise);
  const counts = options.constructCounts ?? {};
  const weakTargets =
    options.weakChars && options.weakChars.length > 0 ? options.weakChars : DEFAULT_HARD_SYMBOLS;

  let score = 0;

  if (options.excludeId && exercise.id === options.excludeId) score += 2000;
  if (memory.getLastId() === exercise.id) score += 1000;
  if (memory.hasId(exercise.id)) score += 110;
  if (memory.hasExact(exact)) score += 85;
  if (memory.hasStructural(struct)) score += 45;
  if (memory.isFamilyRecent(family, 4)) score += 25;
  score += Math.min(12, memory.getFamilyCount(family) * 2);

  if (focusMode === 'topic' && options.topicConstructId) {
    if (constructs.includes(options.topicConstructId)) {
      score -= 220;
    } else {
      score += 220;
    }
  } else if (focusMode === 'weak-keys') {
    const hits = countCharHits(exercise.code, weakTargets);
    score -= Math.min(160, hits * 18);
  } else if (focusMode === 'adaptive') {
    if (constructs.length > 0) {
      let avgCount = 0;
      for (const cid of constructs) avgCount += counts[cid] ?? 0;
      avgCount /= constructs.length;
      score += Math.min(120, avgCount * 22);
      const hasUnseen = constructs.some((cid) => (counts[cid] ?? 0) === 0);
      if (hasUnseen) score -= 50;
    }
    const hits = countCharHits(exercise.code, weakTargets);
    score -= Math.min(90, hits * 12);
  } else {
    // Mixed: gentle nudge toward underpracticed constructs for broad language coverage.
    if (constructs.length > 0) {
      const hasUnseen = constructs.some((cid) => (counts[cid] ?? 0) === 0);
      if (hasUnseen) score -= 24;
    }
  }

  return score;
}

export function selectAdaptiveCodeExercise(
  candidates: readonly CodeExercise[],
  memory: SelectionMemory,
  seed: number,
  options: AdaptiveSelectionOptions = {}
): CodeExercise | null {
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0] ?? null;

  const rng = createSeededRng(seed);
  const shuffled = shuffledCopy(candidates, rng);

  let best = shuffled[0] as CodeExercise;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const cand of shuffled) {
    const score = scoreCodeCandidate(cand, memory, options);
    if (score < bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return best;
}
