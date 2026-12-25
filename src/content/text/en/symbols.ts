import type { TextDifficulty } from '../../../core/index.ts';

export const NUMBER_PATTERNS: Record<TextDifficulty, readonly string[]> = {
  easy: ['10', '25', '42', '50', '64', '75', '88', '99', '100', '128', '256', '512'],
  normal: [
    '1998',
    '2026',
    '3.14',
    '48.5',
    '1024',
    '4096',
    '08:30',
    '14:45',
    '75%',
    '99.2',
    '3000',
    '600',
  ],
  hard: [
    '1,250.75',
    '4,096',
    '2026-12-25',
    '0.0042',
    '18.95%',
    '65,535',
    '98.60',
    '127.0.0.1',
    '3600',
    '192.168',
  ],
  expert: [
    '1,048,576',
    '3.141592',
    '2026-12-25T22:07',
    '99.985%',
    '42.00-19.75',
    '0xFF00',
    '65536/1024',
    '8,388,608',
  ],
};

export const SYMBOL_TOKENS: Record<TextDifficulty, readonly string[]> = {
  easy: ['()', '[]', '{}', '!=', '==', '&&', '||', '->', '+=', '-='],
  normal: ['(a+b)', '[0..9]', '{x:1}', 'a>=b', 'a<=b', 'f(x)', 'x!=y', '$10.00', '50%', '#tag'],
  hard: [
    'a*b+c/d',
    'fn(x)=>x',
    'user@mail',
    '~./path',
    'a&&b||c',
    'k:v=1;',
    '<>!=',
    '"ok",',
    '^a+b$',
    'i++',
  ],
  expert: [
    '^[a-z0-9_-]+$',
    'fn(a?:T)=>a??b',
    'map<K,V>[k]',
    '$(cmd|grep -v)',
    'a===b&&c!==d',
    '{...p,id:1}',
    'x<<1|y>>2',
  ],
};

export const PUNCTUATION_SENTENCES: Record<TextDifficulty, readonly string[]> = {
  easy: [
    'Wait: did you save the draft, or should I print it?',
    'Yes, please bring pens, notebooks, and a clear ruler.',
    'Ready? Start calmly; accuracy matters more than speed.',
    'She smiled, paused briefly, and said, "That works well."',
  ],
  normal: [
    'Check three details: spelling, spacing (single spaces only), and final punctuation!',
    'At 09:30, the team noted: "Zero regressions; all 12 checks passed."',
    'Short notes, kept neat and dated, save hours during weekly reviews.',
    "Don't rush past commas, colons, apostrophes, or quotes; they shape every sentence.",
  ],
  hard: [
    'Verify bounds (min: 10, max: 3,600); reject NaN, Infinity, or empty strings!',
    'Wait: is "alpha-beta" hyphenated, quoted, or written as two separate words?',
    'Use semicolons to separate balanced clauses; use colons before lists, examples, or conclusions.',
  ],
  expert: [
    'Note (ref. #42-B): "If x >= 100%, clamp to 100.0; else round(x, 1)." Verified!',
    'Edge cases [0, -1, 1e-6] must match: strict (===), exact, and repeatable; no shortcuts!',
  ],
};
