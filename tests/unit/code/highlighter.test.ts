import type { LanguageFn } from 'highlight.js';
import bash from 'highlight.js/lib/languages/bash';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import css from 'highlight.js/lib/languages/css';
import go from 'highlight.js/lib/languages/go';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  clearHighlightCache,
  registerGrammarForTest,
  tokenizeCodeSync,
} from '../../../src/features/code-practice/highlighter.ts';

const SAMPLE_GRAMMARS: Record<string, LanguageFn> = {
  c,
  cpp,
  python,
  javascript,
  typescript,
  go,
  sql,
  bash,
  xml,
  css,
  json,
};

beforeAll(() => {
  for (const [id, fn] of Object.entries(SAMPLE_GRAMMARS)) {
    registerGrammarForTest(id, fn);
  }
});

describe('local structured syntax highlighter', () => {
  it('preserves exact source length and produces semantic scopes without HTML injection', () => {
    const samples: Array<[string, string]> = [
      ['python', 'def add(a: int, b: int) -> int:\n    return a + b'],
      ['javascript', 'const msg = "<img src=x onerror=alert(1)>";'],
      ['typescript', 'interface User { id: string; active: boolean }'],
      ['cpp', '#include <vector>\nint main() { return 0; }'],
      ['go', 'func sum(a, b int) int {\n\treturn a + b\n}'],
      ['xml', '<div class="box"><script>alert(1)</script></div>'],
      ['css', '.btn { color: #087f75; padding: 0.5rem; }'],
      ['json', '{\n  "ok": true,\n  "count": 42\n}'],
      ['sql', 'SELECT id FROM users WHERE active = TRUE;'],
      ['bash', 'if [ -f "README.md" ]; then echo "ok"; fi'],
    ];

    for (const [grammar, code] of samples) {
      const tokens = tokenizeCodeSync(code, grammar);
      expect(tokens, `tokens for ${grammar}`).not.toBeNull();
      expect(tokens?.length).toBe(code.length);
      expect(tokens?.some((t) => t !== null)).toBe(true);
    }
  });

  it('returns cached token arrays on repeated calls for identical input', () => {
    clearHighlightCache();
    const code = 'const answer = 42;';
    const first = tokenizeCodeSync(code, 'javascript');
    const second = tokenizeCodeSync(code, 'javascript');
    expect(second).toBe(first);
  });

  it('falls back safely to null for unregistered grammars', () => {
    expect(tokenizeCodeSync('let x = 1;', 'nonexistent-grammar-xyz')).toBeNull();
    expect(tokenizeCodeSync('', 'javascript')).toBeNull();
  });
});
