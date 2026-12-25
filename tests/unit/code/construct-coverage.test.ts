import { describe, expect, it } from 'vitest';
import {
  SessionAdaptiveState,
  selectAdaptiveCodeExercise,
} from '../../../src/content/code/adaptive.ts';
import {
  getAllLanguageCoverageSpecs,
  getConstructsForLanguage,
  getLanguageCoverageSpec,
  measureConstructCoverage,
} from '../../../src/content/code/constructRegistry.ts';
import { GENERATOR_VERSION, generateCodeExercise } from '../../../src/content/code/generator.ts';
import {
  IDIOM_TEMPLATES,
  getAllIdiomFamilyCounts,
  getIdiomTemplatesForLanguage,
} from '../../../src/content/code/idioms.ts';
import { CODE_LANGUAGE_META } from '../../../src/content/code/meta.ts';
import { getExercisesForSelection } from '../../../src/content/code/registry.ts';
import type { CodeLanguageId } from '../../../src/content/code/types.ts';
import {
  SelectionMemory,
  exactFingerprint,
  structuralFingerprint,
} from '../../../src/content/selection.ts';

describe('language-specific construct coverage registry', () => {
  it('defines tailored construct specs for all 18 supported languages', () => {
    const specs = getAllLanguageCoverageSpecs();
    expect(specs).toHaveLength(18);

    const expectedIds = CODE_LANGUAGE_META.map((m) => m.id).sort();
    expect(specs.map((s) => s.language).sort()).toEqual(expectedIds);

    for (const spec of specs) {
      expect(spec.constructs.length).toBeGreaterThanOrEqual(3);
      expect(spec.keywords.length).toBeGreaterThan(0);
      expect(spec.operators.length).toBeGreaterThan(0);
      const uniqueIds = new Set(spec.constructs.map((c) => c.id));
      expect(uniqueIds.size).toBe(spec.constructs.length);
      for (const c of spec.constructs) {
        expect(['beginner', 'intermediate', 'advanced']).toContain(c.difficulty);
      }
    }

    // Tailored specs: HTML/CSS/JSON must not require C++/Rust-specific constructs.
    const cppIds = getConstructsForLanguage('cpp').map((c) => c.id);
    const jsonIds = getConstructsForLanguage('json').map((c) => c.id);
    expect(cppIds).toContain('cpp:templates');
    expect(cppIds).toContain('cpp:concepts-ranges');
    expect(jsonIds).toContain('json:schema-patterns');
    expect(jsonIds).not.toContain('cpp:templates');
  });

  it('has language-specific idiom families for all 18 languages', () => {
    expect(GENERATOR_VERSION).toBeGreaterThanOrEqual(3);
    const counts = getAllIdiomFamilyCounts();
    for (const meta of CODE_LANGUAGE_META) {
      expect(counts[meta.id] ?? 0, `idioms for ${meta.id}`).toBeGreaterThanOrEqual(2);
    }
    expect(IDIOM_TEMPLATES.length).toBeGreaterThanOrEqual(45);
  });

  it('achieves broad construct coverage across curated plus generated exercises', () => {
    const gaps: string[] = [];
    for (const meta of CODE_LANGUAGE_META) {
      const lang = meta.id as CodeLanguageId;
      const curated = [...getExercisesForSelection(lang)];
      const idioms = getIdiomTemplatesForLanguage(lang).map((tmpl, idx) =>
        generateCodeExercise({
          language: lang,
          difficulty: 'advanced',
          constructId: tmpl.constructIds[0] ?? null,
          seed: 1000 + idx * 17,
        })
      );
      const report = measureConstructCoverage(lang, [...curated, ...idioms]);
      expect(report.constructCoverageRatio, `${lang} construct coverage`).toBeGreaterThanOrEqual(
        0.75
      );
      if (report.constructsMissing.length > 0) {
        gaps.push(`${lang}: ${report.constructsMissing.join(', ')}`);
      }
    }
    expect(gaps.length).toBeLessThanOrEqual(4);
  });

  it('generates deterministic, diverse snippets with bounded duplication', () => {
    const exactHashes = new Set<string>();
    const structuralHashes = new Set<string>();
    let total = 0;

    for (const meta of CODE_LANGUAGE_META) {
      const lang = meta.id as CodeLanguageId;
      // Determinism check
      const a = generateCodeExercise({
        language: lang,
        difficulty: 'intermediate',
        preferIdioms: true,
        seed: 777,
      });
      const b = generateCodeExercise({
        language: lang,
        difficulty: 'intermediate',
        preferIdioms: true,
        seed: 777,
      });
      expect(a.code).toBe(b.code);
      expect(a.id).toBe(b.id);

      for (let i = 0; i < 30; i += 1) {
        const diff = i % 3 === 0 ? 'beginner' : i % 3 === 1 ? 'intermediate' : 'advanced';
        const ex = generateCodeExercise({
          language: lang,
          difficulty: diff,
          seed: 2000 + i * 31 + meta.id.charCodeAt(0) * 7,
        });
        total += 1;
        exactHashes.add(exactFingerprint(ex.code));
        structuralHashes.add(structuralFingerprint(ex.code));
      }
    }

    const exactDupRate = (total - exactHashes.size) / total;
    expect(exactDupRate).toBeLessThan(0.05);
    expect(structuralHashes.size).toBeGreaterThanOrEqual(100);
  });
});

describe('coverage-aware selection and privacy-first session memory', () => {
  it('defaults SelectionMemory to in-memory storage without touching localStorage', () => {
    const calls: string[] = [];
    const origLocal = globalThis.localStorage;
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => {
          calls.push(`get:${k}`);
          return null;
        },
        setItem: (k: string) => {
          calls.push(`set:${k}`);
        },
      },
    });
    try {
      const memory = new SelectionMemory('intabkeys.test.privacy');
      memory.record({ id: 'ex-1', exactHash: 'ex:1', structuralHash: 'st:1', family: 'fam' });
      expect(memory.hasId('ex-1')).toBe(true);
      expect(calls).toEqual([]);
    } finally {
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: origLocal,
      });
    }
  });

  it('prioritizes topic constructs, weak symbols, and underpracticed constructs', () => {
    const memory = new SelectionMemory('intabkeys.adaptive.test');
    const adaptive = new SessionAdaptiveState();

    const cppBasic = {
      id: 'cpp-basic',
      language: 'cpp' as const,
      title: 'basic loop',
      difficulty: 'beginner' as const,
      category: 'control-flow' as const,
      indentStyle: 'spaces-4' as const,
      license: 'original' as const,
      code: 'int sum(int n) { int s = 0; for (int i = 0; i < n; i++) s += i; return s; }',
      constructIds: ['cpp:control-flow'],
    };
    const cppTemplate = generateCodeExercise({
      language: 'cpp',
      difficulty: 'advanced',
      constructId: 'cpp:concepts-ranges',
      seed: 42,
    });
    const cppLambda = generateCodeExercise({
      language: 'cpp',
      difficulty: 'intermediate',
      constructId: 'cpp:lambdas',
      seed: 43,
    });
    const pool = [cppBasic, cppTemplate, cppLambda];

    // Topic mode picks exact requested construct.
    const topicPick = selectAdaptiveCodeExercise(pool, memory, 10, {
      focusMode: 'topic',
      topicConstructId: 'cpp:concepts-ranges',
    });
    expect(topicPick?.id).toBe(cppTemplate.id);

    // Record cppBasic and cppLambda as practiced; adaptive prefers unseen cppTemplate.
    adaptive.recordExercise(cppBasic, [
      { char: '|', attempts: 5, errors: 4, errorRate: 0.8 },
      { char: '<', attempts: 5, errors: 3, errorRate: 0.6 },
    ]);
    adaptive.recordExercise(cppLambda);
    expect(adaptive.getWeakChars(2)).toEqual(['|', '<']);

    const adaptivePick = selectAdaptiveCodeExercise(pool, memory, 11, {
      focusMode: 'adaptive',
      weakChars: adaptive.getWeakChars(),
      constructCounts: adaptive.getConstructCountsSnapshot(),
    });
    expect(adaptivePick?.id).toBe(cppTemplate.id);

    // Weak-keys mode picks snippet containing the most weak symbols.
    const weakPick = selectAdaptiveCodeExercise([cppBasic, cppTemplate], memory, 12, {
      focusMode: 'weak-keys',
      weakChars: ['|', '<', '>'],
    });
    expect(weakPick?.id).toBe(cppTemplate.id);

    // excludeId keeps Next from immediately repeating the same exercise.
    const nextPick = selectAdaptiveCodeExercise([cppBasic, cppTemplate], memory, 13, {
      focusMode: 'mixed',
      excludeId: cppTemplate.id,
    });
    expect(nextPick?.id).toBe(cppBasic.id);

    const spec = getLanguageCoverageSpec('cpp');
    expect(adaptive.getUnderpractisedConstructs('cpp', 2).length).toBe(2);
    expect(spec.constructs.some((c) => c.id === 'cpp:concepts-ranges')).toBe(true);
  });
});
