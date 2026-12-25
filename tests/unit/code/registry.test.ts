import { describe, expect, it } from 'vitest';
import {
  buildLineCountPrompt,
  buildMultiExercisePrompt,
  getCodeLanguage,
  getCodeLanguages,
  getExercisesForSelection,
  pickCodeExercise,
} from '../../../src/content/code/registry.ts';
import { validatePracticeConfig } from '../../../src/core/index.ts';
import { DEFAULT_CODE_CONFIG } from '../../../src/features/code-practice/config.ts';

const EXPECTED_LANGUAGES = [
  'c',
  'cpp',
  'python',
  'javascript',
  'typescript',
  'java',
  'csharp',
  'rust',
  'go',
  'kotlin',
  'swift',
  'php',
  'ruby',
  'sql',
  'bash',
  'html',
  'css',
  'json',
] as const;

describe('code language registry', () => {
  it('registers all 18 approved languages with unique exercise IDs and balanced difficulties', () => {
    const languages = getCodeLanguages();
    expect(languages.map((l) => l.id).sort()).toEqual([...EXPECTED_LANGUAGES].sort());

    const seenIds = new Set<string>();
    for (const lang of languages) {
      expect(lang.exercises.length).toBeGreaterThanOrEqual(8);
      const byDiff = { beginner: 0, intermediate: 0, advanced: 0 };

      for (const ex of lang.exercises) {
        expect(seenIds.has(ex.id), `duplicate id ${ex.id}`).toBe(false);
        seenIds.add(ex.id);
        expect(ex.language).toBe(lang.id);
        expect(ex.license).toBe('original');
        expect(ex.code.trim().length).toBeGreaterThan(10);
        expect(ex.code).not.toContain('\r');
        expect(ex.code).not.toContain('\u2014');
        byDiff[ex.difficulty] += 1;
      }

      expect(byDiff.beginner).toBeGreaterThanOrEqual(2);
      expect(byDiff.intermediate).toBeGreaterThanOrEqual(2);
      expect(byDiff.advanced).toBeGreaterThanOrEqual(2);
    }
  });

  it('uses literal tabs in Go exercises and preserves source indentation', () => {
    const go = getCodeLanguage('go');
    expect(go?.defaultIndent).toBe('tabs');
    for (const ex of go?.exercises ?? []) {
      expect(ex.indentStyle).toBe('tabs');
      expect(ex.code).toContain('\t');
    }
  });

  it('supports mixed-language selection and difficulty filtering', () => {
    const allMixed = getExercisesForSelection('mixed');
    const langSet = new Set(allMixed.map((e) => e.language));
    expect(langSet.size).toBe(18);

    const advancedMixed = getExercisesForSelection('mixed', 'advanced');
    expect(advancedMixed.length).toBeGreaterThanOrEqual(18);
    expect(advancedMixed.every((e) => e.difficulty === 'advanced')).toBe(true);

    const py = pickCodeExercise('python', 'beginner', 1);
    expect(py.language).toBe('python');
    expect(py.difficulty).toBe('beginner');
  });

  it('builds valid multi-exercise and line-count prompts', () => {
    const multi = buildMultiExercisePrompt('javascript', 'intermediate', 3, 2);
    expect(multi.exercises.length).toBe(3);
    expect(multi.code).toContain('\n\n');

    const lines = buildLineCountPrompt('python', 'beginner', 10, 1);
    expect(lines.code.split('\n').length).toBe(10);
  });

  it('validates default code configuration against core schema', () => {
    const result = validatePracticeConfig(DEFAULT_CODE_CONFIG);
    expect(result.ok).toBe(true);
  });
});
