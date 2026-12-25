import { describe, expect, it } from 'vitest';
import { getHumanLanguage, listHumanLanguages } from '../../../src/content/registry.ts';
import { ENGLISH_WORDS } from '../../../src/content/text/en/words.ts';
import {
  ENGLISH_EXAM_PASSAGES,
  ENGLISH_PARAGRAPHS,
  ENGLISH_QUOTES,
  ENGLISH_SENTENCES,
} from '../../../src/content/text/en/passages.ts';
import {
  CAPITALIZATION_DRILLS,
  PUNCTUATION_SENTENCES,
  SYMBOL_TOKENS,
} from '../../../src/content/text/en/symbols.ts';
import { TypingSessionEngine, getPersonalBestKey } from '../../../src/core/index.ts';
import { DEFAULT_TEXT_CONFIG } from '../../../src/features/text-practice/config.ts';

describe('English text content registry', () => {
  it('registers English with all supported categories', () => {
    const langs = listHumanLanguages();
    expect(langs.map((l) => l.id)).toContain('en');
    const en = getHumanLanguage('en');
    expect(en).toBeDefined();
    expect(en?.categories).toEqual(
      expect.arrayContaining([
        'words',
        'sentences',
        'paragraphs',
        'quotes',
        'numbers',
        'punctuation',
        'symbols',
        'weak-keys',
        'custom',
      ])
    );
  });

  it('contains unique IDs and non-empty curated content across tiers', () => {
    const allItems = [
      ...ENGLISH_SENTENCES,
      ...ENGLISH_PARAGRAPHS,
      ...ENGLISH_EXAM_PASSAGES,
      ...ENGLISH_QUOTES,
    ];
    const ids = new Set<string>();
    for (const item of allItems) {
      expect(ids.has(item.id), `duplicate id ${item.id}`).toBe(false);
      ids.add(item.id);
      expect(item.text.trim().length).toBeGreaterThan(10);
      expect(item.attribution.license).toMatch(/^(original|public-domain)$/);
    }

    for (const tier of ['easy', 'normal', 'hard', 'expert'] as const) {
      const words = ENGLISH_WORDS[tier];
      expect(words.length).toBeGreaterThanOrEqual(100);
      expect(new Set(words).size).toBe(words.length);
    }
  });

  it('generates deterministic word, quote, symbol, weak-key, and custom prompts', () => {
    const en = getHumanLanguage('en')!;
    const a = en.generate({
      language: 'en',
      category: 'words',
      format: 'words',
      difficulty: 'normal',
      wordCount: 15,
      includeNumbers: false,
      includePunctuation: false,
      includeSymbols: false,
      seed: 42,
    });
    const b = en.generate({
      language: 'en',
      category: 'words',
      format: 'words',
      difficulty: 'normal',
      wordCount: 15,
      includeNumbers: false,
      includePunctuation: false,
      includeSymbols: false,
      seed: 42,
    });
    expect(a.text).toBe(b.text);
    expect(a.text.split(' ')).toHaveLength(15);

    const nums = en.generate({
      language: 'en',
      category: 'numbers',
      format: 'words',
      difficulty: 'normal',
      wordCount: 10,
      includeNumbers: false,
      includePunctuation: false,
      includeSymbols: false,
      seed: 7,
    });
    expect(nums.text.split(' ')).toHaveLength(10);
    expect(nums.text).toMatch(/\d/);

    const custom = en.generate({
      language: 'en',
      category: 'custom',
      format: 'completion',
      difficulty: 'normal',
      includeNumbers: false,
      includePunctuation: false,
      includeSymbols: false,
      customText: 'line one\r\nline two\r\n',
    });
    expect(custom.text).toBe('line one\nline two');
    expect(custom.isMultiline).toBe(true);

    const weakEmpty = en.generate({
      language: 'en',
      category: 'weak-keys',
      format: 'words',
      difficulty: 'normal',
      wordCount: 10,
      includeNumbers: false,
      includePunctuation: false,
      includeSymbols: false,
      weakChars: [],
    });
    expect(weakEmpty.text).toBe('');

    const weakFilled = en.generate({
      language: 'en',
      category: 'weak-keys',
      format: 'words',
      difficulty: 'normal',
      wordCount: 10,
      includeNumbers: false,
      includePunctuation: false,
      includeSymbols: false,
      weakChars: ['z', ';'],
      seed: 9,
    });
    expect(weakFilled.text.split(' ')).toHaveLength(10);
  });

  it('supports Capitalization modifier, drills, full 32 ASCII symbols, and case-sensitive scoring', () => {
    const en = getHumanLanguage('en')!;
    const allPunctAndSymbols = [
      ...Object.values(SYMBOL_TOKENS).flat(),
      ...Object.values(PUNCTUATION_SENTENCES).flat(),
    ].join(' ');
    const requiredAsciiSymbols = '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~';
    const missing = [...requiredAsciiSymbols].filter((ch) => !allPunctAndSymbols.includes(ch));
    expect(missing).toEqual([]);

    const capCombo = en.generate({
      language: 'en',
      category: 'words',
      format: 'words',
      difficulty: 'hard',
      wordCount: 40,
      includeNumbers: true,
      includePunctuation: true,
      includeSymbols: true,
      includeCapitalization: true,
      seed: 17,
    });
    expect(capCombo.text).toMatch(/[A-Z]/);
    expect(capCombo.text).toMatch(/[a-z]/);

    const capDrill = en.generate({
      language: 'en',
      category: 'capitalization',
      format: 'words',
      difficulty: 'normal',
      wordCount: 25,
      includeNumbers: false,
      includePunctuation: false,
      includeSymbols: false,
      seed: 5,
    });
    expect(capDrill.text).toMatch(/[A-Z]/);
    expect(CAPITALIZATION_DRILLS.easy.length).toBeGreaterThanOrEqual(4);

    // Personal-best key distinguishes includeCapitalization
    expect(getPersonalBestKey(DEFAULT_TEXT_CONFIG)).not.toBe(
      getPersonalBestKey({ ...DEFAULT_TEXT_CONFIG, includeCapitalization: true })
    );

    // Case-sensitive matching: lowercase 'a' for uppercase 'A' counts as an error
    let now = 0;
    const engine = new TypingSessionEngine({
      config: { ...DEFAULT_TEXT_CONFIG, format: 'completion', durationSeconds: undefined },
      targetText: 'Ab',
      clock: { now: () => now },
    });
    engine.processText('a');
    now = 1000;
    engine.processText('b');
    const snap = engine.getSnapshot();
    expect(snap.metrics.counters.incorrectChars).toBe(1);
    expect(snap.metrics.counters.correctChars).toBe(1);
    expect(snap.metrics.accuracy).toBe(50);
  });
});
