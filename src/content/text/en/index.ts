import type {
  GeneratedTextPrompt,
  HumanLanguageDescriptor,
  TextCategory,
  TextGenerationRequest,
  TextItem,
} from '../../types.ts';
import {
  SelectionMemory,
  createSeededRng,
  selectDiverseCandidate,
  shuffledCopy,
} from '../../selection.ts';
import {
  ENGLISH_EXAM_PASSAGES,
  ENGLISH_PARAGRAPHS,
  ENGLISH_QUOTES,
  ENGLISH_SENTENCES,
} from './passages.ts';
import { ENGLISH_WORDS } from './words.ts';
import {
  ACRONYMS,
  CAPITALIZATION_DRILLS,
  MIXED_CASE_TOKENS,
  NUMBER_PATTERNS,
  PROPER_NOUNS,
  PUNCTUATION_SENTENCES,
  SYMBOL_TOKENS,
} from './symbols.ts';

const ORIGINAL_ATTRIBUTION = { author: 'InTab Keys', license: 'original' } as const;
const PUNCTUATION_MARKS = [',', '.', ';', ':', '!', '?'] as const;
const SYMBOL_POOL = ['()', '[]', '{}', '&', '#', '@', '%', '*', '+', '=', '/', '-'] as const;
const textSelectionMemory = new SelectionMemory('intabkeys.text.recent');

function pickRandom<T>(items: readonly T[], rng: () => number): T {
  const index = Math.floor(rng() * items.length);
  return items[index] as T;
}

function pickTargetWordCount(request: TextGenerationRequest): number {
  if (request.format === 'words' && request.wordCount) {
    return request.wordCount;
  }
  if (request.format === 'time' || request.format === 'exam') {
    const duration = request.durationSeconds ?? 60;
    // Generate enough words so typical typists do not run out before the timer finishes.
    return Math.min(350, Math.max(40, Math.ceil(duration * 2.2)));
  }
  return 25;
}

const CAPITALIZATION_RATE: Record<TextGenerationRequest['difficulty'], number> = {
  easy: 0.22,
  normal: 0.3,
  hard: 0.4,
  expert: 0.48,
};

function applyCapitalization(
  word: string,
  difficulty: TextGenerationRequest['difficulty'],
  rng: () => number
): string {
  const rate = CAPITALIZATION_RATE[difficulty];
  if (rng() >= rate) return word;
  const roll = rng();
  if (roll < 0.32) {
    return pickRandom(PROPER_NOUNS[difficulty], rng);
  }
  if (roll < 0.56) {
    return pickRandom(ACRONYMS[difficulty], rng);
  }
  if (roll < 0.74 && difficulty !== 'easy') {
    return pickRandom(MIXED_CASE_TOKENS[difficulty], rng);
  }
  return /^[a-z]/.test(word) ? word.charAt(0).toUpperCase() + word.slice(1) : word;
}

function decorateWord(
  word: string,
  request: TextGenerationRequest,
  rng: () => number,
  index: number,
  total: number
): string {
  let out = word;
  if (request.includeNumbers && rng() < 0.14) {
    out = pickRandom(NUMBER_PATTERNS[request.difficulty], rng);
  } else if (request.includeSymbols && rng() < 0.14) {
    const sym = pickRandom(SYMBOL_TOKENS[request.difficulty], rng);
    out = rng() < 0.5 ? `${out} ${sym}` : sym;
  } else if (request.includeCapitalization) {
    out = applyCapitalization(out, request.difficulty, rng);
  }
  if (request.includePunctuation) {
    if (index === 0 || (rng() < 0.16 && /^[a-z]/.test(out))) {
      out = out.charAt(0).toUpperCase() + out.slice(1);
    }
    if (index === total - 1) {
      out += '.';
    } else if (rng() < 0.18) {
      out += pickRandom(PUNCTUATION_MARKS, rng);
    }
  }
  return out;
}

function buildWordsPrompt(request: TextGenerationRequest, rng: () => number): GeneratedTextPrompt {
  const pool = ENGLISH_WORDS[request.difficulty];
  const targetCount = pickTargetWordCount(request);
  const words: string[] = [];
  let bag = shuffledCopy(pool, rng);
  let bagIdx = 0;
  let prev = '';

  while (words.length < targetCount) {
    if (bagIdx >= bag.length) {
      bag = shuffledCopy(pool, rng);
      if (bag.length > 1 && bag[0] === prev) {
        const swap = bag[1] as string;
        bag[1] = bag[0] as string;
        bag[0] = swap;
      }
      bagIdx = 0;
    }
    const candidate = bag[bagIdx] as string;
    bagIdx += 1;
    prev = candidate;
    const decorated = decorateWord(candidate, request, rng, words.length, targetCount);
    words.push(...decorated.split(' ').filter(Boolean));
  }

  return {
    text: words.slice(0, targetCount).join(' '),
    attribution: ORIGINAL_ATTRIBUTION,
    itemId: null,
    isMultiline: false,
  };
}

function selectByDifficulty(
  items: readonly TextItem[],
  difficulty: TextGenerationRequest['difficulty']
): readonly TextItem[] {
  const exact = items.filter((item) => item.difficulty === difficulty);
  return exact.length > 0 ? exact : items;
}

function buildFromCollection(
  items: readonly TextItem[],
  request: TextGenerationRequest,
  rng: () => number,
  extendForTimed = false
): GeneratedTextPrompt {
  const pool = selectByDifficulty(items, request.difficulty);
  const picked = selectDiverseCandidate(
    pool.map((item) => ({ item, id: item.id, text: item.text, family: request.category })),
    textSelectionMemory,
    request.seed ?? Date.now()
  );
  const first = picked?.item ?? pickRandom(pool, rng);
  textSelectionMemory.record({
    id: first.id,
    exactHash: first.id,
    family: request.category,
  });

  if (!extendForTimed || (request.format !== 'time' && request.format !== 'exam')) {
    return {
      text: first.text,
      attribution: first.attribution,
      itemId: first.id,
      isMultiline: first.text.includes('\n'),
    };
  }

  const targetWords = pickTargetWordCount(request);
  const chunks: string[] = [first.text];
  const usedIds = new Set<string>([first.id]);
  let count = first.text.split(/\s+/).length;
  let bag = shuffledCopy(items, rng);
  let idx = 0;
  let guard = 0;
  while (count < targetWords && guard < 16) {
    if (idx >= bag.length) {
      bag = shuffledCopy(items, rng);
      idx = 0;
      usedIds.clear();
    }
    const next = bag[idx] as TextItem;
    idx += 1;
    if (usedIds.has(next.id)) {
      guard += 1;
      continue;
    }
    usedIds.add(next.id);
    chunks.push(next.text);
    count += next.text.split(/\s+/).length;
    guard += 1;
  }

  return {
    text: chunks.join(' '),
    attribution: chunks.length === 1 ? first.attribution : ORIGINAL_ATTRIBUTION,
    itemId: chunks.length === 1 ? first.id : null,
    isMultiline: false,
  };
}

function buildWeakKeyPrompt(
  request: TextGenerationRequest,
  rng: () => number
): GeneratedTextPrompt {
  const targets = (request.weakChars ?? []).filter(
    (ch) => ch.length > 0 && ch !== ' ' && ch !== '\n'
  );
  if (targets.length === 0) {
    return {
      text: '',
      attribution: null,
      itemId: null,
      isMultiline: false,
    };
  }

  const allWords = [...ENGLISH_WORDS.easy, ...ENGLISH_WORDS.normal, ...ENGLISH_WORDS.hard];
  const lowerTargets = targets.map((t) => t.toLowerCase());
  const matchingWords = allWords.filter((w) =>
    lowerTargets.some((ch) => w.toLowerCase().includes(ch))
  );
  const pool = matchingWords.length > 0 ? matchingWords : ENGLISH_WORDS[request.difficulty];
  const targetCount = pickTargetWordCount(request);
  const out: string[] = [];

  for (let i = 0; i < targetCount; i += 1) {
    if (targets.some((ch) => /[^\p{L}\p{N}\s]/u.test(ch)) && rng() < 0.35) {
      const sym = pickRandom(
        targets.filter((ch) => /[^\p{L}\p{N}\s]/u.test(ch)),
        rng
      );
      out.push(`${pickRandom(pool, rng)}${sym}`);
    } else {
      out.push(pickRandom(pool, rng));
    }
  }

  return {
    text: out.join(' '),
    attribution: ORIGINAL_ATTRIBUTION,
    itemId: null,
    isMultiline: false,
  };
}

function buildNumbersPrompt(
  request: TextGenerationRequest,
  rng: () => number
): GeneratedTextPrompt {
  const pool = NUMBER_PATTERNS[request.difficulty];
  const targetCount = pickTargetWordCount(request);
  const out: string[] = [];
  for (let i = 0; i < targetCount; i += 1) {
    out.push(pickRandom(pool, rng));
  }
  return {
    text: out.join(' '),
    attribution: ORIGINAL_ATTRIBUTION,
    itemId: null,
    isMultiline: false,
  };
}

function buildSymbolsPrompt(
  request: TextGenerationRequest,
  rng: () => number
): GeneratedTextPrompt {
  const pool = SYMBOL_TOKENS[request.difficulty];
  const targetCount = pickTargetWordCount(request);
  const out: string[] = [];
  for (let i = 0; i < targetCount; i += 1) {
    out.push(rng() < 0.8 ? pickRandom(pool, rng) : pickRandom(SYMBOL_POOL, rng));
  }
  return {
    text: out.join(' '),
    attribution: ORIGINAL_ATTRIBUTION,
    itemId: null,
    isMultiline: false,
  };
}

function buildPunctuationPrompt(
  request: TextGenerationRequest,
  rng: () => number
): GeneratedTextPrompt {
  const pool = PUNCTUATION_SENTENCES[request.difficulty];
  const first = pickRandom(pool, rng);
  if (request.format !== 'time' && request.format !== 'exam') {
    return { text: first, attribution: ORIGINAL_ATTRIBUTION, itemId: null, isMultiline: false };
  }
  const targetWords = pickTargetWordCount(request);
  const chunks = [first];
  let count = first.split(/\s+/).length;
  let guard = 0;
  while (count < targetWords && guard < 12) {
    const next = pickRandom(pool, rng);
    chunks.push(next);
    count += next.split(/\s+/).length;
    guard += 1;
  }
  return {
    text: chunks.join(' '),
    attribution: ORIGINAL_ATTRIBUTION,
    itemId: null,
    isMultiline: false,
  };
}

function buildCapitalizationPrompt(
  request: TextGenerationRequest,
  rng: () => number
): GeneratedTextPrompt {
  const sentences = CAPITALIZATION_DRILLS[request.difficulty];
  const bag = shuffledCopy(sentences, rng);
  const first = bag[0] as string;
  if (request.format !== 'time' && request.format !== 'exam' && request.format !== 'words') {
    return { text: first, attribution: ORIGINAL_ATTRIBUTION, itemId: null, isMultiline: false };
  }
  const targetWords = pickTargetWordCount(request);
  const chunks: string[] = [first];
  let count = first.split(/\s+/).length;
  let idx = 1;
  let guard = 0;
  while (count < targetWords && guard < 16) {
    const nextPool =
      idx % 2 === 0
        ? [
            pickRandom(PROPER_NOUNS[request.difficulty], rng),
            pickRandom(ACRONYMS[request.difficulty], rng),
            pickRandom(MIXED_CASE_TOKENS[request.difficulty], rng),
          ].join(' ')
        : (bag[idx % bag.length] as string);
    chunks.push(nextPool);
    count += nextPool.split(/\s+/).length;
    idx += 1;
    guard += 1;
  }
  return {
    text: chunks.join(' '),
    attribution: ORIGINAL_ATTRIBUTION,
    itemId: null,
    isMultiline: false,
  };
}

export const ENGLISH_CATEGORIES: readonly TextCategory[] = [
  'words',
  'sentences',
  'paragraphs',
  'quotes',
  'numbers',
  'punctuation',
  'symbols',
  'capitalization',
  'weak-keys',
  'custom',
];

export const englishLanguage: HumanLanguageDescriptor = {
  id: 'en',
  name: 'English',
  nativeName: 'English',
  categories: ENGLISH_CATEGORIES,
  generate(request: TextGenerationRequest): GeneratedTextPrompt {
    if (request.format === 'zen') {
      return { text: '', attribution: null, itemId: null, isMultiline: true };
    }

    if (request.category === 'custom') {
      const normalized = (request.customText ?? '').replace(/\r\n?/g, '\n').trimEnd();
      return {
        text: normalized,
        attribution: null,
        itemId: null,
        isMultiline: normalized.includes('\n'),
      };
    }

    const rng = createSeededRng(request.seed ?? Date.now());

    if (request.format === 'exam') {
      return buildFromCollection(ENGLISH_EXAM_PASSAGES, request, rng, true);
    }

    switch (request.category) {
      case 'words':
        return buildWordsPrompt(request, rng);
      case 'sentences':
        return buildFromCollection(ENGLISH_SENTENCES, request, rng, true);
      case 'paragraphs':
        return buildFromCollection(ENGLISH_PARAGRAPHS, request, rng, true);
      case 'quotes':
        return buildFromCollection(ENGLISH_QUOTES, request, rng, false);
      case 'numbers':
        return buildNumbersPrompt(request, rng);
      case 'punctuation':
        return buildPunctuationPrompt(request, rng);
      case 'symbols':
        return buildSymbolsPrompt(request, rng);
      case 'capitalization':
        return buildCapitalizationPrompt(request, rng);
      case 'weak-keys':
        return buildWeakKeyPrompt(request, rng);
    }
  },
};
