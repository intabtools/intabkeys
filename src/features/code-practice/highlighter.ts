import hljs from 'highlight.js/lib/core';
import type { LanguageFn } from 'highlight.js';

export type SyntaxTokenKind =
  | 'keyword'
  | 'string'
  | 'comment'
  | 'number'
  | 'type'
  | 'title'
  | 'attr'
  | 'built_in'
  | 'literal'
  | 'meta'
  | 'operator'
  | 'variable'
  | 'selector'
  | 'tag';

type GrammarLoader = () => Promise<{ default: LanguageFn }>;

const GRAMMAR_LOADERS: Readonly<Record<string, GrammarLoader>> = {
  c: () => import('highlight.js/lib/languages/c'),
  cpp: () => import('highlight.js/lib/languages/cpp'),
  python: () => import('highlight.js/lib/languages/python'),
  javascript: () => import('highlight.js/lib/languages/javascript'),
  typescript: () => import('highlight.js/lib/languages/typescript'),
  java: () => import('highlight.js/lib/languages/java'),
  csharp: () => import('highlight.js/lib/languages/csharp'),
  rust: () => import('highlight.js/lib/languages/rust'),
  go: () => import('highlight.js/lib/languages/go'),
  kotlin: () => import('highlight.js/lib/languages/kotlin'),
  swift: () => import('highlight.js/lib/languages/swift'),
  php: () => import('highlight.js/lib/languages/php'),
  ruby: () => import('highlight.js/lib/languages/ruby'),
  sql: () => import('highlight.js/lib/languages/sql'),
  bash: () => import('highlight.js/lib/languages/bash'),
  xml: () => import('highlight.js/lib/languages/xml'),
  css: () => import('highlight.js/lib/languages/css'),
  json: () => import('highlight.js/lib/languages/json'),
};

const loadedGrammars = new Set<string>();
const inflightGrammars = new Map<string, Promise<boolean>>();
const highlightCache = new Map<string, readonly (SyntaxTokenKind | null)[] | null>();
const MAX_CACHE_ENTRIES = 64;

interface EmitterNode {
  scope?: string;
  children?: readonly (string | EmitterNode)[];
}

function mapScope(scope: string | undefined): SyntaxTokenKind | null {
  if (!scope) return null;
  const primary = scope.split('.')[0] ?? scope;
  switch (primary) {
    case 'keyword':
      return 'keyword';
    case 'string':
    case 'regexp':
    case 'char':
    case 'template-string':
      return 'string';
    case 'comment':
    case 'doctag':
      return 'comment';
    case 'number':
      return 'number';
    case 'type':
    case 'class':
      return 'type';
    case 'title':
    case 'section':
      return 'title';
    case 'attr':
    case 'attribute':
    case 'property':
      return 'attr';
    case 'built_in':
      return 'built_in';
    case 'literal':
    case 'symbol':
      return 'literal';
    case 'meta':
      return 'meta';
    case 'operator':
      return 'operator';
    case 'variable':
    case 'template-variable':
    case 'params':
      return 'variable';
    case 'selector-tag':
    case 'selector-class':
    case 'selector-id':
    case 'selector-pseudo':
      return 'selector';
    case 'name':
    case 'tag':
      return 'tag';
    default:
      return null;
  }
}

function collectNodeTokens(
  node: string | EmitterNode,
  inherited: SyntaxTokenKind | null,
  outTokens: (SyntaxTokenKind | null)[],
  outText: string[]
): void {
  if (typeof node === 'string') {
    outText.push(node);
    for (let i = 0; i < node.length; i += 1) {
      outTokens.push(inherited);
    }
    return;
  }
  const active = mapScope(node.scope) ?? inherited;
  if (!node.children) return;
  for (const child of node.children) {
    collectNodeTokens(child, active, outTokens, outText);
  }
}

export function isGrammarLoaded(grammarId: string): boolean {
  return loadedGrammars.has(grammarId) || Boolean(hljs.getLanguage(grammarId));
}

export function registerGrammarForTest(grammarId: string, fn: LanguageFn): void {
  if (!hljs.getLanguage(grammarId)) {
    hljs.registerLanguage(grammarId, fn);
  }
  loadedGrammars.add(grammarId);
}

export async function ensureGrammarLoaded(grammarId: string): Promise<boolean> {
  if (isGrammarLoaded(grammarId)) {
    loadedGrammars.add(grammarId);
    return true;
  }
  const loader = GRAMMAR_LOADERS[grammarId];
  if (!loader) return false;

  const existing = inflightGrammars.get(grammarId);
  if (existing) return existing;

  const promise = loader()
    .then((mod) => {
      if (!hljs.getLanguage(grammarId)) {
        hljs.registerLanguage(grammarId, mod.default);
      }
      loadedGrammars.add(grammarId);
      return true;
    })
    .catch(() => false)
    .finally(() => {
      inflightGrammars.delete(grammarId);
    });

  inflightGrammars.set(grammarId, promise);
  return promise;
}

/**
 * Safely produces a per-UTF-16-code-unit syntax token array using highlight.js's
 * structured emitter tree. Never emits or injects HTML and falls back to null if
 * highlighting fails or does not preserve the exact source text.
 */
export function tokenizeCodeSync(
  source: string,
  grammarId: string
): readonly (SyntaxTokenKind | null)[] | null {
  if (!source || !isGrammarLoaded(grammarId)) return null;

  const cacheKey = `${grammarId}\0${source}`;
  if (highlightCache.has(cacheKey)) {
    return highlightCache.get(cacheKey) ?? null;
  }

  let result: readonly (SyntaxTokenKind | null)[] | null = null;
  try {
    const highlighted = hljs.highlight(source, {
      language: grammarId,
      ignoreIllegals: true,
    }) as { _emitter?: { rootNode?: EmitterNode } };
    const rootNode = highlighted._emitter?.rootNode;
    if (rootNode) {
      const tokens: (SyntaxTokenKind | null)[] = [];
      const textParts: string[] = [];
      collectNodeTokens(rootNode, null, tokens, textParts);
      // Verify verbatim preservation before accepting token styling.
      if (textParts.join('') === source && tokens.length === source.length) {
        result = tokens;
      }
    }
  } catch {
    result = null;
  }

  if (highlightCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = highlightCache.keys().next().value;
    if (firstKey !== undefined) highlightCache.delete(firstKey);
  }
  highlightCache.set(cacheKey, result);
  return result;
}

export function clearHighlightCache(): void {
  highlightCache.clear();
}
