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

/** Covers all 32 printable ASCII punctuation and symbol characters across difficulties. */
export const SYMBOL_TOKENS: Record<TextDifficulty, readonly string[]> = {
  easy: ['()', '[]', '{}', '!=', '==', '&&', '||', '->', '+=', '-=', 'a+b', 'x/y', "it's", '"hi"'],
  normal: [
    '(a+b)',
    '[0..9]',
    '{x:1}',
    'a>=b',
    'a<=b',
    'f(x)',
    'x!=y',
    '$10.00',
    '50%',
    '#tag',
    'user_id',
    'path\\file',
  ],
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
    '`cmd`',
    'a?b:c',
  ],
  expert: [
    '^[a-z0-9_-]+$',
    'fn(a?:T)=>a??b',
    'map<K,V>[k]',
    '$(cmd|grep -v)',
    'a===b&&c!==d',
    '{...p,id:1}',
    'x<<1|y>>2',
    '`${k}=\\"${v}\\"`',
    '~mask&0xFF',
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

export const PROPER_NOUNS: Record<TextDifficulty, readonly string[]> = {
  easy: [
    'London',
    'Paris',
    'Tokyo',
    'Delhi',
    'India',
    'Japan',
    'Monday',
    'Friday',
    'January',
    'April',
    'River',
    'Ada',
  ],
  normal: [
    'Berlin',
    'Toronto',
    'Sydney',
    'Zurich',
    'Lisbon',
    'Wednesday',
    'September',
    'November',
    'Newton',
    'Curie',
    'Euler',
    'Gauss',
  ],
  hard: [
    'Reykjavik',
    'Edinburgh',
    'Melbourne',
    'Singapore',
    'Fibonacci',
    'Descartes',
    'Lovelace',
    'Turing',
    'Fahrenheit',
    'Mediterranean',
  ],
  expert: [
    'Copenhagen',
    'Kyoto',
    'Helsinki',
    'Archimedes',
    'Alexandria',
    'PostgreSQL',
    'Kubernetes',
    'Switzerland',
    'Massachusetts',
    'Byzantine',
  ],
};

export const ACRONYMS: Record<TextDifficulty, readonly string[]> = {
  easy: ['API', 'CPU', 'RAM', 'USB', 'PDF', 'URL', 'GPS', 'UTC', 'FAQ', 'SSD'],
  normal: ['HTML', 'CSS', 'JSON', 'HTTP', 'HTTPS', 'SMTP', 'UUID', 'UTF', 'CLI', 'GUI'],
  hard: ['ANSI', 'ASCII', 'POSIX', 'REGEX', 'SHA', 'TLS', 'WASM', 'DOM', 'ARIA', 'MIME'],
  expert: ['ECMAScript', 'IEEE', 'OAUTH', 'GRPC', 'YAML', 'TOML', 'CORS', 'CSRF', 'HMAC', 'SIMD'],
};

export const MIXED_CASE_TOKENS: Record<TextDifficulty, readonly string[]> = {
  easy: ['GitHub', 'iPhone', 'macOS', 'JavaScript', 'YouTube', 'OneDrive'],
  normal: ['TypeScript', 'camelCase', 'PascalCase', 'OpenGL', 'GraphQL', 'NodeJS', 'InTab'],
  hard: ['XMLHttpRequest', 'IndexedDB', 'WebSocket', 'ResizeObserver', 'DataTransfer', 'RegExp'],
  expert: [
    'getBoundingClientRect',
    'MutationObserver',
    'AudioContext',
    'URLSearchParams',
    'TextDecoder',
    'AbortController',
  ],
};

/** Natural capitalization drills covering all 26 uppercase and lowercase English letters. */
export const CAPITALIZATION_DRILLS: Record<TextDifficulty, readonly string[]> = {
  easy: [
    'Alice, Bob, and Clara met in Delhi on Monday.',
    'Keep Focus Steady: Quality Beats Quickness.',
    'Visit Japan, Korea, Norway, or Wales in July.',
    'Xavier and Yvonne packed Zero extra boxes on Friday.',
  ],
  normal: [
    'HTTP and JSON power modern API services across UTC regions.',
    'Ada Lovelace wrote notes in London before Zurich hosted conferences.',
    'Use HTML, CSS, and TypeScript with GitHub for clean builds.',
    'Quick Zebra jumps over Lazy Oxen while Quiet Foxes watch.',
  ],
  hard: [
    'PostgreSQL, GraphQL, and IndexedDB handle strict UTF-8 validation in macOS and Linux.',
    'WASM modules, CORS headers, and TLS certificates safeguard API endpoints.',
    'Review camelCase vs PascalCase naming across ResizeObserver and WebSocket handlers.',
  ],
  expert: [
    'ECMAScript XMLHttpRequest, URLSearchParams, and AbortController manage async HTTP/TLS streams.',
    'IEEE 754 precision matters in OpenGL, SIMD, and cryptographic HMAC-SHA pipelines.',
    'Verify ARIA roles, ASCII bounds (A-Z, a-z, 0-9), and CSRF protections before release.',
  ],
};
