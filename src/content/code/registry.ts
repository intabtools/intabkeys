import type { CodeDifficulty } from '../../core/index.ts';
import {
  SelectionMemory,
  createSeededRng,
  exactFingerprint,
  selectDiverseCandidate,
  shuffledCopy,
  structuralFingerprint,
} from '../selection.ts';
import { generateCodeExercise } from './generator.ts';
import {
  BASH_EXERCISES,
  CSS_EXERCISES,
  HTML_EXERCISES,
  JSON_EXERCISES,
  SQL_EXERCISES,
} from './languages/dataWebShell.ts';
import { DEEP_EXERCISES_BY_LANG } from './languages/deepModules.ts';
import {
  CSHARP_EXERCISES,
  JAVA_EXERCISES,
  KOTLIN_EXERCISES,
  SWIFT_EXERCISES,
} from './languages/jvmDotnetMobile.ts';
import {
  JAVASCRIPT_EXERCISES,
  PHP_EXERCISES,
  PYTHON_EXERCISES,
  RUBY_EXERCISES,
  TYPESCRIPT_EXERCISES,
} from './languages/scripting.ts';
import { C_EXERCISES, CPP_EXERCISES, GO_EXERCISES, RUST_EXERCISES } from './languages/systems.ts';
import type {
  CodeExercise,
  CodeLanguageDescriptor,
  CodeLanguageId,
  CodeLanguageSelection,
} from './types.ts';

export type {
  CodeExercise,
  CodeExerciseCategory,
  CodeIndentStyle,
  CodeLanguageDescriptor,
  CodeLanguageId,
  CodeLanguageSelection,
} from './types.ts';

function withDeep(
  language: CodeLanguageId,
  base: readonly CodeExercise[]
): readonly CodeExercise[] {
  const extra = DEEP_EXERCISES_BY_LANG[language];
  return extra ? [...base, ...extra] : base;
}

const CODE_LANGUAGES: readonly CodeLanguageDescriptor[] = [
  {
    id: 'c',
    name: 'C',
    group: 'Systems',
    hljsGrammar: 'c',
    defaultIndent: 'spaces-4',
    exercises: withDeep('c', C_EXERCISES),
  },
  {
    id: 'cpp',
    name: 'C++',
    group: 'Systems',
    hljsGrammar: 'cpp',
    defaultIndent: 'spaces-4',
    exercises: withDeep('cpp', CPP_EXERCISES),
  },
  {
    id: 'rust',
    name: 'Rust',
    group: 'Systems',
    hljsGrammar: 'rust',
    defaultIndent: 'spaces-4',
    exercises: withDeep('rust', RUST_EXERCISES),
  },
  {
    id: 'go',
    name: 'Go',
    group: 'Systems',
    hljsGrammar: 'go',
    defaultIndent: 'tabs',
    exercises: withDeep('go', GO_EXERCISES),
  },
  {
    id: 'python',
    name: 'Python',
    group: 'Scripting & Web',
    hljsGrammar: 'python',
    defaultIndent: 'spaces-4',
    exercises: withDeep('python', PYTHON_EXERCISES),
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    group: 'Scripting & Web',
    hljsGrammar: 'javascript',
    defaultIndent: 'spaces-2',
    exercises: withDeep('javascript', JAVASCRIPT_EXERCISES),
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    group: 'Scripting & Web',
    hljsGrammar: 'typescript',
    defaultIndent: 'spaces-2',
    exercises: withDeep('typescript', TYPESCRIPT_EXERCISES),
  },
  {
    id: 'php',
    name: 'PHP',
    group: 'Scripting & Web',
    hljsGrammar: 'php',
    defaultIndent: 'spaces-4',
    exercises: withDeep('php', PHP_EXERCISES),
  },
  {
    id: 'ruby',
    name: 'Ruby',
    group: 'Scripting & Web',
    hljsGrammar: 'ruby',
    defaultIndent: 'spaces-2',
    exercises: withDeep('ruby', RUBY_EXERCISES),
  },
  {
    id: 'java',
    name: 'Java',
    group: 'JVM, .NET & Mobile',
    hljsGrammar: 'java',
    defaultIndent: 'spaces-4',
    exercises: withDeep('java', JAVA_EXERCISES),
  },
  {
    id: 'csharp',
    name: 'C#',
    group: 'JVM, .NET & Mobile',
    hljsGrammar: 'csharp',
    defaultIndent: 'spaces-4',
    exercises: withDeep('csharp', CSHARP_EXERCISES),
  },
  {
    id: 'kotlin',
    name: 'Kotlin',
    group: 'JVM, .NET & Mobile',
    hljsGrammar: 'kotlin',
    defaultIndent: 'spaces-4',
    exercises: withDeep('kotlin', KOTLIN_EXERCISES),
  },
  {
    id: 'swift',
    name: 'Swift',
    group: 'JVM, .NET & Mobile',
    hljsGrammar: 'swift',
    defaultIndent: 'spaces-4',
    exercises: withDeep('swift', SWIFT_EXERCISES),
  },
  {
    id: 'sql',
    name: 'SQL',
    group: 'Data, Shell & Markup',
    hljsGrammar: 'sql',
    defaultIndent: 'spaces-2',
    exercises: withDeep('sql', SQL_EXERCISES),
  },
  {
    id: 'bash',
    name: 'Bash',
    group: 'Data, Shell & Markup',
    hljsGrammar: 'bash',
    defaultIndent: 'spaces-2',
    exercises: withDeep('bash', BASH_EXERCISES),
  },
  {
    id: 'html',
    name: 'HTML',
    group: 'Data, Shell & Markup',
    hljsGrammar: 'xml',
    defaultIndent: 'spaces-2',
    exercises: withDeep('html', HTML_EXERCISES),
  },
  {
    id: 'css',
    name: 'CSS',
    group: 'Data, Shell & Markup',
    hljsGrammar: 'css',
    defaultIndent: 'spaces-2',
    exercises: withDeep('css', CSS_EXERCISES),
  },
  {
    id: 'json',
    name: 'JSON',
    group: 'Data, Shell & Markup',
    hljsGrammar: 'json',
    defaultIndent: 'spaces-2',
    exercises: withDeep('json', JSON_EXERCISES),
  },
];

const LANGUAGE_MAP = new Map<CodeLanguageId, CodeLanguageDescriptor>(
  CODE_LANGUAGES.map((lang) => [lang.id, lang])
);

const codeSelectionMemory = new SelectionMemory('intabkeys.code.recent');

export const CODE_LANGUAGE_GROUPS: readonly CodeLanguageDescriptor['group'][] = [
  'Systems',
  'Scripting & Web',
  'JVM, .NET & Mobile',
  'Data, Shell & Markup',
];

export function getCodeLanguages(): readonly CodeLanguageDescriptor[] {
  return CODE_LANGUAGES;
}

export function getCodeLanguage(id: string): CodeLanguageDescriptor | undefined {
  return LANGUAGE_MAP.get(id as CodeLanguageId);
}

export function getCodeLanguageDisplayName(selection: CodeLanguageSelection): string {
  if (selection === 'mixed') return 'Mixed';
  return getCodeLanguage(selection)?.name ?? selection;
}

export function getExercisesForSelection(
  language: CodeLanguageSelection,
  difficulty?: CodeDifficulty
): readonly CodeExercise[] {
  const pool =
    language === 'mixed'
      ? CODE_LANGUAGES.flatMap((lang) => lang.exercises)
      : (getCodeLanguage(language)?.exercises ?? []);
  if (!difficulty) return pool;
  return pool.filter((ex) => ex.difficulty === difficulty);
}

export function getExerciseById(id: string): CodeExercise | undefined {
  for (const lang of CODE_LANGUAGES) {
    const found = lang.exercises.find((ex) => ex.id === id);
    if (found) return found;
  }
  return undefined;
}

export function recordExerciseSelection(exercise: CodeExercise): void {
  codeSelectionMemory.record({
    id: exercise.id,
    exactHash: exactFingerprint(exercise.code),
    structuralHash: structuralFingerprint(exercise.code),
    family: `${exercise.language}:${exercise.category}`,
  });
}

export function resetCodeSelectionMemory(): void {
  codeSelectionMemory.reset();
}

export function pickCodeExercise(
  language: CodeLanguageSelection,
  difficulty: CodeDifficulty,
  seed: number,
  exerciseId?: string | null,
  options?: { readonly symbolDrill?: boolean; readonly excludeId?: string | null }
): CodeExercise {
  if (exerciseId) {
    const match = getExerciseById(exerciseId);
    if (match && (language === 'mixed' || match.language === language)) {
      recordExerciseSelection(match);
      return match;
    }
  }

  if (options?.symbolDrill) {
    const rng = createSeededRng(seed);
    const targetLang =
      language === 'mixed'
        ? (CODE_LANGUAGES[Math.floor(rng() * CODE_LANGUAGES.length)]?.id ?? 'python')
        : language;
    const generated = generateCodeExercise({
      language: targetLang,
      difficulty,
      family: 'symbol-drill',
      seed,
    });
    recordExerciseSelection(generated);
    return generated;
  }

  const curatedPool = getExercisesForSelection(language, difficulty);
  const picked = selectDiverseCandidate(
    curatedPool.map((item) => ({
      item,
      id: item.id,
      text: item.code,
      family: `${item.language}:${item.category}`,
    })),
    codeSelectionMemory,
    seed,
    options?.excludeId
  );

  // When every curated exercise in the filtered pool has been seen recently, blend in a
  // deterministic procedural exercise so practice remains fresh and non-repetitive.
  if (picked && !codeSelectionMemory.hasId(picked.id)) {
    recordExerciseSelection(picked.item);
    return picked.item;
  }

  if (picked && seed % 3 !== 0) {
    recordExerciseSelection(picked.item);
    return picked.item;
  }

  const rng = createSeededRng(seed);
  const targetLang =
    language === 'mixed'
      ? (CODE_LANGUAGES[Math.floor(rng() * CODE_LANGUAGES.length)]?.id ?? 'python')
      : language;
  const generated = generateCodeExercise({ language: targetLang, difficulty, seed });
  recordExerciseSelection(generated);
  return generated;
}

export function sliceExerciseLines(code: string, maxLines: number): string {
  const lines = code.replace(/\r\n?/g, '\n').split('\n');
  return lines.slice(0, Math.max(1, maxLines)).join('\n');
}

export function buildMultiExercisePrompt(
  language: CodeLanguageSelection,
  difficulty: CodeDifficulty,
  count: number,
  seed: number,
  preferredId?: string | null,
  options?: { readonly symbolDrill?: boolean }
): { exercises: readonly CodeExercise[]; code: string } {
  const targetCount = Math.max(1, count);
  const rng = createSeededRng(seed);
  const pool = getExercisesForSelection(language, difficulty);
  const safePool = pool.length > 0 ? pool : PYTHON_EXERCISES;
  const chosen: CodeExercise[] = [];
  const usedIds = new Set<string>();

  if (preferredId && !options?.symbolDrill) {
    const match = getExerciseById(preferredId);
    if (match && (language === 'mixed' || match.language === language)) {
      chosen.push(match);
      usedIds.add(match.id);
    }
  }

  let bag = shuffledCopy(safePool, rng);
  let bagIdx = 0;
  let genSeed = seed + 101;

  while (chosen.length < targetCount) {
    if (options?.symbolDrill) {
      const targetLang =
        language === 'mixed'
          ? (CODE_LANGUAGES[Math.floor(rng() * CODE_LANGUAGES.length)]?.id ?? 'python')
          : language;
      const ex = generateCodeExercise({
        language: targetLang,
        difficulty,
        family: 'symbol-drill',
        seed: genSeed,
      });
      genSeed += 17;
      chosen.push(ex);
      continue;
    }

    if (bagIdx < bag.length) {
      const candidate = bag[bagIdx] as CodeExercise;
      bagIdx += 1;
      if (!usedIds.has(candidate.id)) {
        usedIds.add(candidate.id);
        chosen.push(candidate);
        continue;
      }
    }

    // Pool exhausted for this multi-exercise session: append fresh procedural exercises
    // instead of repeating earlier snippets in the same session.
    const targetLang =
      language === 'mixed'
        ? (CODE_LANGUAGES[Math.floor(rng() * CODE_LANGUAGES.length)]?.id ?? 'python')
        : language;
    const generated = generateCodeExercise({
      language: targetLang,
      difficulty,
      seed: genSeed,
    });
    genSeed += 17;
    if (!usedIds.has(generated.id)) {
      usedIds.add(generated.id);
      chosen.push(generated);
    } else if (bag.length > 0) {
      bag = shuffledCopy(safePool, rng);
      bagIdx = 0;
    }
  }

  if (chosen[0]) {
    recordExerciseSelection(chosen[0]);
  }

  return {
    exercises: chosen,
    code: chosen.map((ex) => ex.code).join('\n\n'),
  };
}

export function buildLineCountPrompt(
  language: CodeLanguageSelection,
  difficulty: CodeDifficulty,
  lineCount: number,
  seed: number,
  preferredId?: string | null,
  options?: { readonly symbolDrill?: boolean }
): { exercises: readonly CodeExercise[]; code: string } {
  const targetLines = Math.max(1, lineCount);
  const rng = createSeededRng(seed);
  const pool = getExercisesForSelection(language, difficulty);
  const safePool = pool.length > 0 ? pool : PYTHON_EXERCISES;
  const chosen: CodeExercise[] = [];
  const lines: string[] = [];
  const usedIds = new Set<string>();

  if (preferredId && !options?.symbolDrill) {
    const match = getExerciseById(preferredId);
    if (match && (language === 'mixed' || match.language === language)) {
      chosen.push(match);
      usedIds.add(match.id);
      lines.push(...match.code.split('\n'));
    }
  }

  const bag = shuffledCopy(safePool, rng);
  let bagIdx = 0;
  let genSeed = seed + 307;
  let guard = 0;

  while (lines.length < targetLines && guard < 200) {
    let ex: CodeExercise;
    if (options?.symbolDrill) {
      const targetLang =
        language === 'mixed'
          ? (CODE_LANGUAGES[Math.floor(rng() * CODE_LANGUAGES.length)]?.id ?? 'python')
          : language;
      ex = generateCodeExercise({
        language: targetLang,
        difficulty,
        family: 'symbol-drill',
        seed: genSeed,
      });
      genSeed += 23;
    } else if (bagIdx < bag.length) {
      ex = bag[bagIdx] as CodeExercise;
      bagIdx += 1;
      if (usedIds.has(ex.id)) {
        guard += 1;
        continue;
      }
      usedIds.add(ex.id);
    } else {
      const targetLang =
        language === 'mixed'
          ? (CODE_LANGUAGES[Math.floor(rng() * CODE_LANGUAGES.length)]?.id ?? 'python')
          : language;
      ex = generateCodeExercise({
        language: targetLang,
        difficulty,
        seed: genSeed,
      });
      genSeed += 23;
    }

    if (lines.length > 0) lines.push('');
    chosen.push(ex);
    lines.push(...ex.code.split('\n'));
    guard += 1;
  }

  if (chosen[0]) {
    recordExerciseSelection(chosen[0]);
  }

  return {
    exercises: chosen,
    code: lines.slice(0, targetLines).join('\n'),
  };
}
