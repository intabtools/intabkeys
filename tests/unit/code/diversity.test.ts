import { describe, expect, it } from 'vitest';
import {
  SelectionMemory,
  exactFingerprint,
  selectDiverseCandidate,
  structuralFingerprint,
  structuralSimilarity,
} from '../../../src/content/selection.ts';
import { measureLanguageCoverage } from '../../../src/content/code/coverage.ts';
import { GENERATOR_FAMILIES, generateCodeExercise } from '../../../src/content/code/generator.ts';
import {
  buildMultiExercisePrompt,
  getCodeLanguages,
  pickCodeExercise,
  resetCodeSelectionMemory,
} from '../../../src/content/code/registry.ts';
import {
  buildLineCountPromptLazy,
  buildMultiExercisePromptLazy,
  loadExercisesForSelection,
} from '../../../src/content/code/loader.ts';

describe('selection memory and structural fingerprinting', () => {
  it('treats variable-renamed code as structurally identical while distinguishing algorithms', () => {
    const a = 'function clamp(value, low, high) { if (value < low) return low; return value; }';
    const b =
      'function bound(num, minVal, maxVal) { if (num < minVal) return minVal; return num; }';
    const c =
      'function sumAll(items) { let total = 0; for (const x of items) total += x; return total; }';

    expect(exactFingerprint(a)).not.toBe(exactFingerprint(b));
    expect(structuralFingerprint(a)).toBe(structuralFingerprint(b));
    expect(structuralFingerprint(a)).not.toBe(structuralFingerprint(c));
    expect(structuralSimilarity(a, b)).toBe(1);
    expect(structuralSimilarity(a, c)).toBeLessThan(0.5);
  });

  it('bounds recent memory and avoids repeating the previous item across reshuffles', () => {
    const mem = new SelectionMemory('test.recent', null);
    for (let i = 0; i < 100; i += 1) {
      mem.record({ id: `id-${i}`, exactHash: `ex:${i}`, structuralHash: `st:${i}`, family: 'f' });
    }
    expect(mem.getSnapshot().recentIds.length).toBe(64);
    expect(mem.hasId('id-99')).toBe(true);
    expect(mem.hasId('id-0')).toBe(false);

    const pool = [
      { item: 'A', id: 'a', text: 'alpha beta gamma' },
      { item: 'B', id: 'b', text: 'delta epsilon zeta' },
    ];
    const next = selectDiverseCandidate(pool, mem, 42, 'a');
    expect(next?.id).toBe('b');
  });
});

describe('procedural code generator and coverage matrix', () => {
  it('generates deterministic, valid exercises across all 18 languages and families', () => {
    for (const lang of getCodeLanguages()) {
      for (const family of GENERATOR_FAMILIES) {
        const first = generateCodeExercise({
          language: lang.id,
          difficulty: 'intermediate',
          family,
          seed: 12345,
        });
        const repeat = generateCodeExercise({
          language: lang.id,
          difficulty: 'intermediate',
          family,
          seed: 12345,
        });
        expect(repeat).toEqual(first);
        expect(first.code).not.toContain('\r');
        expect(first.code).not.toContain('\u2014');
        expect(first.code.trim().length).toBeGreaterThan(20);
        if (lang.id === 'go') {
          expect(first.indentStyle).toBe('tabs');
          expect(first.code).toContain('\t');
        }
      }
    }
  });

  it('avoids duplicate IDs in extended multi-exercise sessions beyond curated pool size', () => {
    resetCodeSelectionMemory();
    const session = buildMultiExercisePrompt('python', 'beginner', 8, 7);
    expect(session.exercises.length).toBe(8);
    const ids = new Set(session.exercises.map((e) => e.id));
    expect(ids.size).toBe(8);
  });

  it('returns distinct content on sequential picks and supports symbol drills', () => {
    resetCodeSelectionMemory();
    const first = pickCodeExercise('typescript', 'beginner', 10);
    const second = pickCodeExercise('typescript', 'beginner', 11, null, {
      excludeId: first.id,
    });
    expect(second.id).not.toBe(first.id);

    const sym = pickCodeExercise('rust', 'intermediate', 99, null, { symbolDrill: true });
    expect(sym.id).toContain('symbol-drill');
    expect(sym.language).toBe('rust');
  });

  it('reports 32/32 curated symbol coverage and expanded depth across all 18 languages', () => {
    let totalCurated = 0;
    const allChars = new Set<string>();
    for (const lang of getCodeLanguages()) {
      const report = measureLanguageCoverage(lang.id, lang.exercises);
      totalCurated += report.exerciseCount;
      for (const s of report.symbolsCovered) allChars.add(s);
      expect(report.exerciseCount).toBe(10);
      expect(report.maxLines).toBeGreaterThanOrEqual(24);
      expect(report.hasMultiline).toBe(true);
      expect(report.symbolCoverageRatio).toBeGreaterThanOrEqual(0.35);
    }
    expect(totalCurated).toBe(180);
    expect(allChars.size).toBe(32);
    expect(allChars.has('^')).toBe(true);
    expect(allChars.has('~')).toBe(true);
  });

  it('maintains low exact duplication across 900 v2 generated samples and sustains long sessions', async () => {
    const exactSeen = new Set<string>();
    let total = 0;
    for (const lang of getCodeLanguages()) {
      for (const family of GENERATOR_FAMILIES) {
        for (let s = 1; s <= 10; s += 1) {
          total += 1;
          const ex = generateCodeExercise({
            language: lang.id,
            difficulty: 'intermediate',
            family,
            seed: s * 97 + lang.id.length * 13,
          });
          exactSeen.add(exactFingerprint(ex.code));
        }
      }
    }
    const dupeRate = (total - exactSeen.size) / total;
    expect(dupeRate).toBeLessThan(0.05);

    const longSession = await buildMultiExercisePromptLazy('python', 'intermediate', 60, 1);
    expect(longSession.exercises.length).toBe(60);
    const uniqueHashes = new Set(longSession.exercises.map((e) => exactFingerprint(e.code)));
    expect(uniqueHashes.size).toBe(60);

    const mixedLines = await buildLineCountPromptLazy('mixed', 'advanced', 200, 3);
    expect(mixedLines.code.split('\n').length).toBe(200);

    const pyLoaded = await loadExercisesForSelection('python');
    expect(pyLoaded.length).toBe(10);
  });
});
