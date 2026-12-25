import type { CodeDifficulty } from '../../core/index.ts';
import {
  SelectionMemory,
  createSeededRng,
  exactFingerprint,
  shuffledCopy,
  structuralFingerprint,
} from '../selection.ts';
import { selectAdaptiveCodeExercise } from './adaptive.ts';
import { getExerciseConstructIds } from './constructRegistry.ts';
import { CODE_LANGUAGE_META, getCodeLanguageMeta } from './meta.ts';
import type {
  CodeExercise,
  CodeFocusMode,
  CodeLanguageId,
  CodeLanguageSelection,
} from './types.ts';

type FamilyLoader = () => Promise<Partial<Record<CodeLanguageId, readonly CodeExercise[]>>>;

const FAMILY_LOADERS: Readonly<Record<CodeLanguageMetaGroup, FamilyLoader>> = {
  Systems: async () => {
    const mod = await import('./languages/systems.ts');
    return {
      c: mod.C_EXERCISES,
      cpp: mod.CPP_EXERCISES,
      rust: mod.RUST_EXERCISES,
      go: mod.GO_EXERCISES,
    };
  },
  'Scripting & Web': async () => {
    const mod = await import('./languages/scripting.ts');
    return {
      python: mod.PYTHON_EXERCISES,
      javascript: mod.JAVASCRIPT_EXERCISES,
      typescript: mod.TYPESCRIPT_EXERCISES,
      php: mod.PHP_EXERCISES,
      ruby: mod.RUBY_EXERCISES,
    };
  },
  'JVM, .NET & Mobile': async () => {
    const mod = await import('./languages/jvmDotnetMobile.ts');
    return {
      java: mod.JAVA_EXERCISES,
      csharp: mod.CSHARP_EXERCISES,
      kotlin: mod.KOTLIN_EXERCISES,
      swift: mod.SWIFT_EXERCISES,
    };
  },
  'Data, Shell & Markup': async () => {
    const mod = await import('./languages/dataWebShell.ts');
    return {
      sql: mod.SQL_EXERCISES,
      bash: mod.BASH_EXERCISES,
      html: mod.HTML_EXERCISES,
      css: mod.CSS_EXERCISES,
      json: mod.JSON_EXERCISES,
    };
  },
};

type CodeLanguageMetaGroup = (typeof CODE_LANGUAGE_META)[number]['group'];

const loadedByLanguage = new Map<CodeLanguageId, readonly CodeExercise[]>();
let deepModulesLoaded: Partial<Record<CodeLanguageId, readonly CodeExercise[]>> | null = null;
let generatorModule: typeof import('./generator.ts') | null = null;

const codeSelectionMemory = new SelectionMemory('intabkeys.code.recent');

async function ensureDeepLoaded(): Promise<
  Partial<Record<CodeLanguageId, readonly CodeExercise[]>>
> {
  if (!deepModulesLoaded) {
    const mod = await import('./languages/deepModules.ts');
    deepModulesLoaded = mod.DEEP_EXERCISES_BY_LANG;
  }
  return deepModulesLoaded;
}

export async function ensureGeneratorLoaded(): Promise<typeof import('./generator.ts')> {
  if (!generatorModule) {
    generatorModule = await import('./generator.ts');
  }
  return generatorModule;
}

export async function loadLanguageExercises(id: CodeLanguageId): Promise<readonly CodeExercise[]> {
  const cached = loadedByLanguage.get(id);
  if (cached) return cached;

  const meta = getCodeLanguageMeta(id);
  if (!meta) return [];

  const [familyMap, deepMap] = await Promise.all([
    FAMILY_LOADERS[meta.group](),
    ensureDeepLoaded(),
  ]);
  for (const [langId, base] of Object.entries(familyMap) as Array<
    [CodeLanguageId, readonly CodeExercise[]]
  >) {
    const extra = deepMap[langId];
    loadedByLanguage.set(langId, extra ? [...base, ...extra] : base);
  }
  return loadedByLanguage.get(id) ?? [];
}

export async function loadExercisesForSelection(
  selection: CodeLanguageSelection,
  difficulty?: CodeDifficulty
): Promise<readonly CodeExercise[]> {
  if (selection === 'mixed') {
    const groups: CodeLanguageMetaGroup[] = [
      'Systems',
      'Scripting & Web',
      'JVM, .NET & Mobile',
      'Data, Shell & Markup',
    ];
    const [maps, deepMap] = await Promise.all([
      Promise.all(groups.map((g) => FAMILY_LOADERS[g]())),
      ensureDeepLoaded(),
    ]);
    for (const map of maps) {
      for (const [langId, base] of Object.entries(map) as Array<
        [CodeLanguageId, readonly CodeExercise[]]
      >) {
        if (!loadedByLanguage.has(langId)) {
          const extra = deepMap[langId];
          loadedByLanguage.set(langId, extra ? [...base, ...extra] : base);
        }
      }
    }
    const all = CODE_LANGUAGE_META.flatMap((m) => loadedByLanguage.get(m.id) ?? []);
    return difficulty ? all.filter((e) => e.difficulty === difficulty) : all;
  }

  const list = await loadLanguageExercises(selection);
  return difficulty ? list.filter((e) => e.difficulty === difficulty) : list;
}

export function recordLazyExerciseSelection(exercise: CodeExercise): void {
  codeSelectionMemory.record({
    id: exercise.id,
    exactHash: exactFingerprint(exercise.code),
    structuralHash: structuralFingerprint(exercise.code),
    family: exercise.generatorFamily ?? `${exercise.language}:${exercise.category}`,
  });
}

export interface PickCodeExerciseOptions {
  readonly symbolDrill?: boolean;
  readonly excludeId?: string | null;
  readonly focusMode?: CodeFocusMode;
  readonly topicConstructId?: string | null;
  readonly weakChars?: readonly string[];
  readonly constructCounts?: Readonly<Record<string, number>>;
}

export async function pickCodeExerciseLazy(
  language: CodeLanguageSelection,
  difficulty: CodeDifficulty,
  seed: number,
  exerciseId?: string | null,
  options?: PickCodeExerciseOptions
): Promise<CodeExercise> {
  const pool = await loadExercisesForSelection(language, difficulty);

  if (exerciseId) {
    const allLangPool = await loadExercisesForSelection(language);
    const match = allLangPool.find((ex) => ex.id === exerciseId);
    if (match) {
      recordLazyExerciseSelection(match);
      return match;
    }
  }

  if (options?.symbolDrill) {
    const gen = await ensureGeneratorLoaded();
    const rng = createSeededRng(seed);
    const targetLang =
      language === 'mixed'
        ? (CODE_LANGUAGE_META[Math.floor(rng() * CODE_LANGUAGE_META.length)]?.id ?? 'python')
        : language;
    const created = gen.generateCodeExercise({
      language: targetLang,
      difficulty,
      family: 'symbol-drill',
      seed,
    });
    recordLazyExerciseSelection(created);
    return created;
  }

  const focusMode: CodeFocusMode = options?.focusMode ?? 'mixed';
  const gen = await ensureGeneratorLoaded();
  const rng = createSeededRng(seed);
  const targetLang =
    language === 'mixed'
      ? (CODE_LANGUAGE_META[Math.floor(rng() * CODE_LANGUAGE_META.length)]?.id ?? 'python')
      : language;

  // Topic focus prioritizes curated or generated exercises matching the chosen construct.
  if (focusMode === 'topic' && options?.topicConstructId) {
    const topicPool = pool.filter((ex) =>
      getExerciseConstructIds(ex).includes(options.topicConstructId as string)
    );
    const generatedTopic = gen.generateCodeExercise({
      language: targetLang,
      difficulty,
      constructId: options.topicConstructId,
      seed,
    });
    const combinedTopic = [...topicPool, generatedTopic];
    const pickedTopic = selectAdaptiveCodeExercise(combinedTopic, codeSelectionMemory, seed, {
      focusMode: 'topic',
      topicConstructId: options.topicConstructId,
      weakChars: options.weakChars,
      constructCounts: options.constructCounts,
      excludeId: options.excludeId,
    });
    const chosen = pickedTopic ?? generatedTopic;
    recordLazyExerciseSelection(chosen);
    return chosen;
  }

  // Generate one idiom candidate alongside curated pool in adaptive/mixed/weak-keys modes
  // so language-specific constructs and fresh structure compete fairly with curated snippets.
  const idiomCandidate = gen.generateCodeExercise({
    language: targetLang,
    difficulty,
    preferIdioms: focusMode === 'adaptive',
    seed,
  });

  const candidates =
    focusMode === 'adaptive' || focusMode === 'weak-keys' ? [...pool, idiomCandidate] : pool;

  const picked = selectAdaptiveCodeExercise(candidates, codeSelectionMemory, seed, {
    focusMode,
    topicConstructId: options?.topicConstructId,
    weakChars: options?.weakChars,
    constructCounts: options?.constructCounts,
    excludeId: options?.excludeId,
  });

  if (picked && picked.id !== options?.excludeId && !codeSelectionMemory.hasId(picked.id)) {
    recordLazyExerciseSelection(picked);
    return picked;
  }
  if (picked && picked.id !== options?.excludeId && seed % 3 !== 0) {
    recordLazyExerciseSelection(picked);
    return picked;
  }

  recordLazyExerciseSelection(idiomCandidate);
  return idiomCandidate;
}

export async function buildMultiExercisePromptLazy(
  language: CodeLanguageSelection,
  difficulty: CodeDifficulty,
  count: number,
  seed: number,
  preferredId?: string | null,
  options?: { readonly symbolDrill?: boolean }
): Promise<{ exercises: readonly CodeExercise[]; code: string }> {
  const [pool, gen] = await Promise.all([
    loadExercisesForSelection(language, difficulty),
    ensureGeneratorLoaded(),
  ]);
  const targetCount = Math.max(1, count);
  const rng = createSeededRng(seed);
  const chosen: CodeExercise[] = [];
  const usedIds = new Set<string>();
  const usedExact = new Set<string>();

  if (preferredId && !options?.symbolDrill) {
    const match = pool.find((ex) => ex.id === preferredId);
    if (match) {
      chosen.push(match);
      usedIds.add(match.id);
      usedExact.add(exactFingerprint(match.code));
    }
  }

  const bag = shuffledCopy(pool, rng);
  let bagIdx = 0;
  let genSeed = seed + 101;
  let guard = 0;

  while (chosen.length < targetCount && guard < targetCount * 8) {
    guard += 1;
    if (!options?.symbolDrill && bagIdx < bag.length) {
      const candidate = bag[bagIdx] as CodeExercise;
      bagIdx += 1;
      const hash = exactFingerprint(candidate.code);
      if (!usedIds.has(candidate.id) && !usedExact.has(hash)) {
        usedIds.add(candidate.id);
        usedExact.add(hash);
        chosen.push(candidate);
        continue;
      }
    }

    const targetLang =
      language === 'mixed'
        ? (CODE_LANGUAGE_META[Math.floor(rng() * CODE_LANGUAGE_META.length)]?.id ?? 'python')
        : language;
    const family = options?.symbolDrill
      ? 'symbol-drill'
      : gen.GENERATOR_FAMILIES[chosen.length % gen.GENERATOR_FAMILIES.length];
    const generated = gen.generateCodeExercise({
      language: targetLang,
      difficulty,
      family,
      seed: genSeed,
    });
    genSeed += 17;
    const hash = exactFingerprint(generated.code);
    if (!usedIds.has(generated.id) && !usedExact.has(hash)) {
      usedIds.add(generated.id);
      usedExact.add(hash);
      chosen.push(generated);
    }
  }

  if (chosen[0]) {
    recordLazyExerciseSelection(chosen[0]);
  }

  return {
    exercises: chosen,
    code: chosen.map((ex) => ex.code).join('\n\n'),
  };
}

export async function buildLineCountPromptLazy(
  language: CodeLanguageSelection,
  difficulty: CodeDifficulty,
  lineCount: number,
  seed: number,
  preferredId?: string | null,
  options?: { readonly symbolDrill?: boolean }
): Promise<{ exercises: readonly CodeExercise[]; code: string }> {
  const [pool, gen] = await Promise.all([
    loadExercisesForSelection(language, difficulty),
    ensureGeneratorLoaded(),
  ]);
  const targetLines = Math.max(1, lineCount);
  const rng = createSeededRng(seed);
  const chosen: CodeExercise[] = [];
  const lines: string[] = [];
  const usedIds = new Set<string>();
  const usedExact = new Set<string>();

  if (preferredId && !options?.symbolDrill) {
    const match = pool.find((ex) => ex.id === preferredId);
    if (match) {
      chosen.push(match);
      usedIds.add(match.id);
      usedExact.add(exactFingerprint(match.code));
      lines.push(...match.code.split('\n'));
    }
  }

  const bag = shuffledCopy(pool, rng);
  let bagIdx = 0;
  let genSeed = seed + 307;
  let guard = 0;

  while (lines.length < targetLines && guard < 200) {
    guard += 1;
    let ex: CodeExercise | null = null;

    if (!options?.symbolDrill && bagIdx < bag.length) {
      const candidate = bag[bagIdx] as CodeExercise;
      bagIdx += 1;
      const hash = exactFingerprint(candidate.code);
      if (!usedIds.has(candidate.id) && !usedExact.has(hash)) {
        ex = candidate;
      }
    }

    if (!ex) {
      const targetLang =
        language === 'mixed'
          ? (CODE_LANGUAGE_META[Math.floor(rng() * CODE_LANGUAGE_META.length)]?.id ?? 'python')
          : language;
      const family = options?.symbolDrill
        ? 'symbol-drill'
        : gen.GENERATOR_FAMILIES[chosen.length % gen.GENERATOR_FAMILIES.length];
      ex = gen.generateCodeExercise({
        language: targetLang,
        difficulty,
        family,
        seed: genSeed,
      });
      genSeed += 23;
    }

    const hash = exactFingerprint(ex.code);
    if (usedExact.has(hash)) continue;
    usedIds.add(ex.id);
    usedExact.add(hash);

    if (lines.length > 0) lines.push('');
    chosen.push(ex);
    lines.push(...ex.code.split('\n'));
  }

  if (chosen[0]) {
    recordLazyExerciseSelection(chosen[0]);
  }

  return {
    exercises: chosen,
    code: lines.slice(0, targetLines).join('\n'),
  };
}
