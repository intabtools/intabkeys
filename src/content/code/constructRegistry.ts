import type { CodeDifficulty } from '../../core/index.ts';
import type { CodeExercise, CodeIndentStyle, CodeLanguageId } from './types.ts';

export type ConstructCategory =
  | 'keywords'
  | 'operators'
  | 'syntax'
  | 'control-flow'
  | 'functions'
  | 'data-structures'
  | 'stdlib'
  | 'oop'
  | 'functional'
  | 'advanced'
  | 'formatting';

export interface ConstructSpec {
  readonly id: string;
  readonly label: string;
  readonly category: ConstructCategory;
  readonly difficulty: CodeDifficulty;
  readonly keywords: readonly string[];
  readonly symbols: readonly string[];
  readonly pattern: RegExp;
}

export interface LanguageCoverageSpec {
  readonly language: CodeLanguageId;
  readonly formattingNote: string;
  readonly defaultIndent: CodeIndentStyle;
  readonly keywords: readonly string[];
  readonly operators: readonly string[];
  readonly constructs: readonly ConstructSpec[];
}

export interface LanguageConstructCoverageReport {
  readonly language: CodeLanguageId;
  readonly exerciseCount: number;
  readonly totalConstructs: number;
  readonly constructsCovered: readonly string[];
  readonly constructsMissing: readonly string[];
  readonly constructCoverageRatio: number;
  readonly keywordsCovered: readonly string[];
  readonly keywordsMissing: readonly string[];
  readonly operatorsCovered: readonly string[];
  readonly operatorsMissing: readonly string[];
  readonly byDifficulty: Readonly<{ beginner: number; intermediate: number; advanced: number }>;
  readonly categoriesCovered: readonly ConstructCategory[];
}

function cSpec(
  id: string,
  label: string,
  category: ConstructCategory,
  difficulty: CodeDifficulty,
  keywords: readonly string[],
  symbols: readonly string[],
  pattern: RegExp
): ConstructSpec {
  return { id, label, category, difficulty, keywords, symbols, pattern };
}

function escapeRegex(raw: string): string {
  return raw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function tokenPresent(code: string, token: string): boolean {
  if (/^[A-Za-z_@][A-Za-z0-9_-]*$/.test(token)) {
    return new RegExp(`(?<![A-Za-z0-9_])${escapeRegex(token)}(?![A-Za-z0-9_])`).test(code);
  }
  return code.includes(token);
}

const LANGUAGE_SPECS: Readonly<Record<CodeLanguageId, LanguageCoverageSpec>> = {
  c: {
    language: 'c',
    formattingNote: '4-space indentation, braces on statement line, trailing semicolons.',
    defaultIndent: 'spaces-4',
    keywords: [
      'int',
      'char',
      'void',
      'const',
      'if',
      'else',
      'for',
      'while',
      'switch',
      'case',
      'return',
      'struct',
      'typedef',
      'enum',
      'sizeof',
      'static',
    ],
    operators: ['=', '==', '!=', '&&', '||', '->', '&', '|', '^', '~', '<<', '>>', '?', ':'],
    constructs: [
      cSpec(
        'c:control-flow',
        'Conditionals & loops',
        'control-flow',
        'beginner',
        ['if', 'else', 'for', 'while', 'switch'],
        ['(', ')', '{', '}', ';'],
        /\b(if|for|while|switch)\s*\(/
      ),
      cSpec(
        'c:functions',
        'Functions & prototypes',
        'functions',
        'beginner',
        ['int', 'void', 'return'],
        ['(', ')', ',', ';'],
        /\b(int|void|double|char|size_t)\s+\w+\s*\(/
      ),
      cSpec(
        'c:pointers',
        'Pointers & references',
        'syntax',
        'intermediate',
        ['const', 'char', 'void'],
        ['*', '&', '->'],
        /(\*\s*\w+|\w+\s*->\s*\w+|&\w+)/
      ),
      cSpec(
        'c:structs',
        'Structs & typedefs',
        'data-structures',
        'intermediate',
        ['struct', 'typedef', 'enum'],
        ['{', '}', '.', ';'],
        /\b(typedef\s+)?(struct|enum)\b/
      ),
      cSpec(
        'c:memory',
        'Dynamic memory & safety',
        'stdlib',
        'advanced',
        ['sizeof', 'malloc', 'free', 'NULL'],
        ['*', '!', '='],
        /\b(malloc|calloc|realloc|free|sizeof)\b/
      ),
      cSpec(
        'c:bitwise',
        'Bitwise masks & shifts',
        'operators',
        'advanced',
        ['unsigned'],
        ['&', '|', '^', '~', '<<', '>>'],
        /([&|^~]|<<|>>)/
      ),
      cSpec(
        'c:fn-pointers',
        'Function pointers',
        'advanced',
        'advanced',
        ['typedef', 'const', 'void'],
        ['(', ')', '*', ','],
        /\(\s*\*\s*\w*\s*\)\s*\(/
      ),
    ],
  },

  cpp: {
    language: 'cpp',
    formattingNote: '4-space indentation, const-correct references, RAII resource ownership.',
    defaultIndent: 'spaces-4',
    keywords: [
      'auto',
      'const',
      'constexpr',
      'noexcept',
      'class',
      'struct',
      'template',
      'typename',
      'concept',
      'requires',
      'return',
      'if',
      'for',
      'using',
      'namespace',
      'public',
      'private',
    ],
    operators: ['::', '->', '&&', '||', '&', '|', '^', '~', '==', '!=', '<', '>', '='],
    constructs: [
      cSpec(
        'cpp:control-flow',
        'Control flow & range loops',
        'control-flow',
        'beginner',
        ['if', 'for', 'auto', 'const'],
        [':', '(', ')', '{', '}'],
        /\bfor\s*\([^)]*:[^)]*\)/
      ),
      cSpec(
        'cpp:pointers-refs',
        'Pointers & references',
        'syntax',
        'intermediate',
        ['const', 'auto'],
        ['&', '*', '->'],
        /(const\s+\w+(?:<[^>]+>)?\s*&|\w+\s*->\s*\w+|\bnullptr\b)/
      ),
      cSpec(
        'cpp:classes-raii',
        'Classes & RAII',
        'oop',
        'intermediate',
        ['class', 'public', 'private', 'explicit'],
        ['::', '~', '{', '}'],
        /\b(class\s+\w+|std::unique_ptr|std::shared_ptr|std::lock_guard|~\w+\s*\()/
      ),
      cSpec(
        'cpp:stl-algorithms',
        'STL containers & algorithms',
        'stdlib',
        'intermediate',
        ['std', 'auto', 'const'],
        ['::', '<', '>', '(', ')'],
        /\bstd::(vector|unordered_map|map|optional|sort|transform|accumulate|find_if|count_if)\b/
      ),
      cSpec(
        'cpp:lambdas',
        'Lambdas & closures',
        'functional',
        'intermediate',
        ['auto', 'return'],
        ['[', ']', '(', ')', '{', '}'],
        /\[[^\]]*\]\s*\([^)]*\)\s*(?:mutable\s*)?(?:->|\{)/
      ),
      cSpec(
        'cpp:templates',
        'Templates & generic code',
        'advanced',
        'advanced',
        ['template', 'typename', 'constexpr'],
        ['<', '>', '::'],
        /\btemplate\s*<[^>]+>/
      ),
      cSpec(
        'cpp:concepts-ranges',
        'Concepts & ranges',
        'advanced',
        'advanced',
        ['concept', 'requires', 'views'],
        ['|', '::', '<', '>'],
        /\b(concept\s+\w+|requires\b|std::views::|std::ranges::)/
      ),
    ],
  },

  rust: {
    language: 'rust',
    formattingNote: '4-space indentation, expression-oriented returns without trailing semicolon.',
    defaultIndent: 'spaces-4',
    keywords: [
      'fn',
      'let',
      'mut',
      'const',
      'struct',
      'enum',
      'trait',
      'impl',
      'match',
      'if',
      'else',
      'for',
      'in',
      'return',
      'pub',
      'use',
      'where',
    ],
    operators: ['->', '=>', '::', '&', '?', '..', '..=', '==', '!=', '&&', '||', '|', '^'],
    constructs: [
      cSpec(
        'rust:control-flow',
        'Loops & conditionals',
        'control-flow',
        'beginner',
        ['if', 'else', 'for', 'in'],
        ['{', '}', '..'],
        /\b(for\s+\S+\s+in|if\s+)/
      ),
      cSpec(
        'rust:ownership',
        'Ownership & borrowing',
        'syntax',
        'intermediate',
        ['let', 'mut', 'fn'],
        ['&', '*', ':'],
        /(&mut\s+|&\s*(?:str|\[|[A-Za-z_]))/
      ),
      cSpec(
        'rust:enums-match',
        'Enums & pattern matching',
        'data-structures',
        'intermediate',
        ['enum', 'match'],
        ['=>', '{', '}', ','],
        /\b(enum\s+\w+|match\s+[\s\S]*=>)/
      ),
      cSpec(
        'rust:result-option',
        'Result & Option handling',
        'stdlib',
        'intermediate',
        ['Result', 'Option', 'Ok', 'Err', 'Some', 'None'],
        ['?', '<', '>', '::'],
        /\b(Result<|Option<|Ok\(|Err\(|Some\()/
      ),
      cSpec(
        'rust:traits',
        'Traits & generics',
        'oop',
        'advanced',
        ['trait', 'impl', 'where'],
        ['<', '>', ':', '::'],
        /\b(trait\s+\w+|impl(?:<[^>]+>)?\s+\w+\s+for\s+)/
      ),
      cSpec(
        'rust:lifetimes',
        'Lifetimes & slices',
        'advanced',
        'advanced',
        ['fn', 'struct', 'impl'],
        ["'", '<', '>', '&'],
        /<'[a-z]\w*/
      ),
      cSpec(
        'rust:iterators',
        'Iterators & closures',
        'functional',
        'intermediate',
        ['iter', 'map', 'filter', 'collect'],
        ['|', '.', '(', ')'],
        /\.(iter|into_iter|map|filter|fold|collect)\s*(?:::<[^>]+>)?\(/
      ),
    ],
  },

  go: {
    language: 'go',
    formattingNote:
      'Literal tab indentation, explicit error returns, idiomatic short declarations.',
    defaultIndent: 'tabs',
    keywords: [
      'func',
      'var',
      'const',
      'type',
      'struct',
      'interface',
      'if',
      'else',
      'for',
      'range',
      'switch',
      'case',
      'return',
      'defer',
      'go',
      'select',
      'chan',
      'make',
    ],
    operators: [':=', '<-', '&&', '||', '==', '!=', '...', '&', '*', '|', '^'],
    constructs: [
      cSpec(
        'go:control-flow',
        'For/range & conditionals',
        'control-flow',
        'beginner',
        ['if', 'for', 'range', 'switch'],
        [':=', '{', '}'],
        /\b(for\s+.*range|if\s+.*;|switch\s+)/
      ),
      cSpec(
        'go:errors',
        'Explicit error handling',
        'stdlib',
        'beginner',
        ['error', 'nil', 'return'],
        ['!=', '==', ':='],
        /\bif\s+err\s*!=\s*nil\b/
      ),
      cSpec(
        'go:structs-methods',
        'Structs & receiver methods',
        'oop',
        'intermediate',
        ['type', 'struct', 'func'],
        ['(', ')', '*', '.'],
        /\bfunc\s*\(\w+\s+\*?\w+\)/
      ),
      cSpec(
        'go:interfaces',
        'Interfaces & composition',
        'oop',
        'intermediate',
        ['type', 'interface'],
        ['{', '}', '(', ')'],
        /\btype\s+\w+\s+interface\b/
      ),
      cSpec(
        'go:defer',
        'Defer & cleanup',
        'syntax',
        'intermediate',
        ['defer', 'func'],
        ['(', ')', '{', '}'],
        /\bdefer\s+/
      ),
      cSpec(
        'go:concurrency',
        'Goroutines & channels',
        'advanced',
        'advanced',
        ['go', 'chan', 'select', 'make'],
        ['<-', '(', ')', '{', '}'],
        /(\bgo\s+func|\bchan\s+|\bselect\s*\{|<-)/
      ),
      cSpec('go:formatting-tabs', 'Tab indentation', 'formatting', 'beginner', [], ['\t'], /\t/),
    ],
  },

  python: {
    language: 'python',
    formattingNote: '4-space indentation, colons before indented blocks, no braces or semicolons.',
    defaultIndent: 'spaces-4',
    keywords: [
      'def',
      'class',
      'return',
      'if',
      'elif',
      'else',
      'for',
      'in',
      'while',
      'try',
      'except',
      'finally',
      'with',
      'as',
      'yield',
      'lambda',
      'import',
      'from',
      'pass',
      'raise',
    ],
    operators: [':', '->', '==', '!=', '<=', '>=', '//', '**', 'and', 'or', 'not', '|', '^', '~'],
    constructs: [
      cSpec(
        'python:control-flow',
        'Conditionals & loops',
        'control-flow',
        'beginner',
        ['if', 'elif', 'else', 'for', 'while'],
        [':', '==', '!='],
        /\b(if|for|while)\b.*:/
      ),
      cSpec(
        'python:functions',
        'Functions & type hints',
        'functions',
        'beginner',
        ['def', 'return'],
        ['(', ')', ':', '->'],
        /\bdef\s+\w+\s*\(/
      ),
      cSpec(
        'python:comprehensions',
        'List & dict comprehensions',
        'functional',
        'intermediate',
        ['for', 'in', 'if'],
        ['[', ']', '{', '}', ':'],
        /[[{][^\]}\n]*\bfor\b[^\]}\n]*\bin\b/
      ),
      cSpec(
        'python:exceptions',
        'Try, except & finally',
        'syntax',
        'intermediate',
        ['try', 'except', 'finally', 'raise'],
        [':', '(', ')'],
        /\b(try:|except\b|finally:|raise\b)/
      ),
      cSpec(
        'python:classes',
        'Classes & dataclasses',
        'oop',
        'intermediate',
        ['class', 'self', 'def'],
        [':', '(', ')', '@'],
        /\bclass\s+\w+/
      ),
      cSpec(
        'python:decorators',
        'Decorators & wrappers',
        'advanced',
        'advanced',
        ['def', 'return', 'functools'],
        ['@', '*', '**'],
        /^\s*@\w+/m
      ),
      cSpec(
        'python:generators',
        'Generators & yield',
        'advanced',
        'advanced',
        ['def', 'yield', 'for'],
        ['(', ')', ':', '->'],
        /\byield\b/
      ),
      cSpec(
        'python:context-managers',
        'Context managers (with)',
        'stdlib',
        'advanced',
        ['with', 'as', 'def'],
        [':', '(', ')'],
        /\bwith\s+[^:\n]+:/
      ),
    ],
  },

  javascript: {
    language: 'javascript',
    formattingNote: '2-space indentation, const by default, arrow callbacks, semicolons.',
    defaultIndent: 'spaces-2',
    keywords: [
      'const',
      'let',
      'function',
      'return',
      'if',
      'else',
      'for',
      'of',
      'class',
      'async',
      'await',
      'try',
      'catch',
      'import',
      'export',
      'new',
    ],
    operators: ['=>', '===', '!==', '&&', '||', '??', '?.', '...', '`', '$'],
    constructs: [
      cSpec(
        'js:functions-arrows',
        'Functions & arrow syntax',
        'functions',
        'beginner',
        ['function', 'const', 'return'],
        ['=>', '(', ')', '{', '}'],
        /(\bfunction\s+\w+|=>\s*[{(a-zA-Z0-9`'"])/
      ),
      cSpec(
        'js:destructuring',
        'Destructuring & spread',
        'syntax',
        'intermediate',
        ['const', 'let'],
        ['{', '}', '[', ']', '...'],
        /(const|let)\s*[{[][^\]}\n=]+[}\]]\s*=|\.\.\.\w+/
      ),
      cSpec(
        'js:promises-async',
        'Promises & async/await',
        'advanced',
        'intermediate',
        ['async', 'await', 'Promise', 'try', 'catch'],
        ['(', ')', '{', '}', '.'],
        /\b(async\b|await\b|new\s+Promise|Promise\.(all|race|allSettled))/
      ),
      cSpec(
        'js:modules',
        'ES modules (import/export)',
        'syntax',
        'intermediate',
        ['import', 'export', 'from', 'default'],
        ['{', '}', ';', "'"],
        /\b(import\s+[\s\S]*from|export\s+(default\s+)?(const|function|class|\{))/
      ),
      cSpec(
        'js:collections',
        'Map, Set & array pipelines',
        'data-structures',
        'intermediate',
        ['Map', 'Set', 'const'],
        ['.', '(', ')', '=>'],
        /\b(new\s+(Map|Set)|\.(map|filter|reduce)\s*\()/
      ),
      cSpec(
        'js:classes',
        'Classes & closures',
        'oop',
        'intermediate',
        ['class', 'constructor', 'this'],
        ['{', '}', '(', ')', '.'],
        /\bclass\s+\w+/
      ),
      cSpec(
        'js:templates-nullish',
        'Templates & nullish ops',
        'operators',
        'beginner',
        ['const', 'return'],
        ['`', '$', '??', '?.'],
        /(\$\{[^}]+\}|\?\?|\?\.)/
      ),
    ],
  },

  typescript: {
    language: 'typescript',
    formattingNote: '2-space indentation, explicit public signatures, strict type annotations.',
    defaultIndent: 'spaces-2',
    keywords: [
      'type',
      'interface',
      'readonly',
      'const',
      'function',
      'return',
      'async',
      'await',
      'export',
      'import',
      'extends',
      'keyof',
      'typeof',
      'unknown',
      'never',
    ],
    operators: [':', '=>', '|', '&', '<', '>', '??', '?.', '===', '!=='],
    constructs: [
      cSpec(
        'ts:interfaces-types',
        'Interfaces & type aliases',
        'data-structures',
        'beginner',
        ['interface', 'type', 'readonly'],
        [':', '{', '}', ';'],
        /\b(interface|type)\s+\w+/
      ),
      cSpec(
        'ts:destructuring-modules',
        'Destructuring & modules',
        'syntax',
        'intermediate',
        ['import', 'export', 'from', 'const'],
        ['{', '}', '...'],
        /\b(import\s+(type\s+)?\{|export\s+(type\s+|interface\s+|function\s+|const\s+))/
      ),
      cSpec(
        'ts:generics',
        'Generics & constraints',
        'advanced',
        'intermediate',
        ['extends', 'keyof', 'function'],
        ['<', '>', ':', ','],
        /<\s*[A-Z]\w*(?:\s+extends\s+[^>]+)?\s*(?:,|>)/
      ),
      cSpec(
        'ts:narrowing',
        'Unions & type narrowing',
        'advanced',
        'intermediate',
        ['typeof', 'in', 'is', 'unknown', 'never'],
        ['|', '===', ':'],
        /(\|\s*\{|\btypeof\s+\w+\s*===|\b\w+\s+is\s+\w+)/
      ),
      cSpec(
        'ts:async-typed',
        'Typed async & Promises',
        'functions',
        'intermediate',
        ['async', 'await', 'Promise'],
        ['<', '>', ':'],
        /\bPromise<[^>]+>/
      ),
      cSpec(
        'ts:utility-mapped',
        'Mapped & utility types',
        'advanced',
        'advanced',
        ['keyof', 'readonly', 'Partial', 'Record', 'Pick', 'Omit'],
        ['[', ']', '{', '}', ':'],
        /(\[K in keyof|\b(Partial|Required|Readonly|Record|Pick|Omit)<)/
      ),
    ],
  },

  java: {
    language: 'java',
    formattingNote: '4-space indentation, explicit access modifiers, PascalCase types.',
    defaultIndent: 'spaces-4',
    keywords: [
      'public',
      'private',
      'static',
      'final',
      'class',
      'interface',
      'record',
      'return',
      'if',
      'else',
      'for',
      'try',
      'catch',
      'throw',
      'new',
      'var',
    ],
    operators: ['->', '::', '&&', '||', '==', '!=', '<', '>', '?', ':'],
    constructs: [
      cSpec(
        'java:control-flow',
        'Loops & conditionals',
        'control-flow',
        'beginner',
        ['if', 'else', 'for', 'switch'],
        ['(', ')', '{', '}'],
        /\b(if|for|while|switch)\s*\(/
      ),
      cSpec(
        'java:oop-records',
        'Classes, interfaces & records',
        'oop',
        'intermediate',
        ['class', 'interface', 'record', 'implements'],
        ['{', '}', '(', ')'],
        /\b(class|interface|record)\s+\w+/
      ),
      cSpec(
        'java:generics',
        'Generics & collections',
        'data-structures',
        'intermediate',
        ['List', 'Map', 'Set', 'Optional'],
        ['<', '>', ','],
        /\b(List|Map|Set|Optional|HashMap|ArrayList)<[^>]+>/
      ),
      cSpec(
        'java:streams',
        'Streams & lambdas',
        'functional',
        'advanced',
        ['stream', 'filter', 'map', 'collect'],
        ['->', '::', '.'],
        /\.(stream|filter|map|collect|reduce)\s*\(|::/
      ),
      cSpec(
        'java:exceptions',
        'Try-with-resources & errors',
        'stdlib',
        'intermediate',
        ['try', 'catch', 'throw', 'finally'],
        ['(', ')', '{', '}'],
        /\b(try\s*\(|catch\s*\(|throw\s+new\b)/
      ),
    ],
  },

  csharp: {
    language: 'csharp',
    formattingNote: '4-space indentation, Allman braces, PascalCase methods and properties.',
    defaultIndent: 'spaces-4',
    keywords: [
      'public',
      'private',
      'static',
      'sealed',
      'class',
      'record',
      'interface',
      'var',
      'return',
      'if',
      'foreach',
      'switch',
      'async',
      'await',
      'using',
      'new',
    ],
    operators: ['=>', '??', '?.', '&&', '||', '==', '!=', '<', '>'],
    constructs: [
      cSpec(
        'cs:control-flow',
        'Foreach & conditionals',
        'control-flow',
        'beginner',
        ['if', 'foreach', 'for', 'return'],
        ['(', ')', '{', '}'],
        /\b(foreach|for|if)\s*\(/
      ),
      cSpec(
        'cs:records-oop',
        'Records, classes & props',
        'oop',
        'intermediate',
        ['record', 'class', 'interface', 'get', 'set'],
        ['{', '}', '=>'],
        /\b(record|class|interface)\s+\w+/
      ),
      cSpec(
        'cs:pattern-matching',
        'Switch expressions & patterns',
        'syntax',
        'intermediate',
        ['switch', 'when', 'is', 'not'],
        ['=>', '_', '{', '}'],
        /\bswitch\s*\{|\bis\s+(not\s+)?null\b/
      ),
      cSpec(
        'cs:linq',
        'LINQ queries & lambdas',
        'functional',
        'intermediate',
        ['Where', 'Select', 'OrderBy', 'GroupBy', 'ToList'],
        ['=>', '.', '(', ')'],
        /\.(Where|Select|OrderBy|GroupBy|Aggregate|ToList)\s*\(/
      ),
      cSpec(
        'cs:async',
        'Async/await & Task',
        'advanced',
        'advanced',
        ['async', 'await', 'Task'],
        ['<', '>', ';'],
        /\b(async\s+Task|await\s+)/
      ),
      cSpec(
        'cs:nullable',
        'Nullable reference types',
        'operators',
        'intermediate',
        ['string', 'var', 'null'],
        ['?', '??', '?.'],
        /(\?\?|\?\.|\bstring\?)/
      ),
    ],
  },

  kotlin: {
    language: 'kotlin',
    formattingNote: '4-space indentation, val over var, expression bodies where concise.',
    defaultIndent: 'spaces-4',
    keywords: [
      'fun',
      'val',
      'var',
      'data',
      'sealed',
      'class',
      'interface',
      'when',
      'if',
      'else',
      'for',
      'in',
      'return',
      'suspend',
      'object',
    ],
    operators: ['?.', '?:', '->', '..', '==', '&&', '||', '!'],
    constructs: [
      cSpec(
        'kt:functions-vals',
        'Functions, val & null safety',
        'functions',
        'beginner',
        ['fun', 'val', 'var'],
        [':', '?.', '?:', '='],
        /\b(fun\s+\w+|\?:|\?\.)/
      ),
      cSpec(
        'kt:sealed-when',
        'Sealed classes & when',
        'oop',
        'intermediate',
        ['sealed', 'data', 'class', 'when', 'is'],
        ['->', '{', '}'],
        /\b(sealed\s+(class|interface)|when\s*[({])/
      ),
      cSpec(
        'kt:collections-scope',
        'Collections & scope funcs',
        'functional',
        'intermediate',
        ['filter', 'map', 'let', 'apply', 'also'],
        ['{', '}', '.'],
        /\.(filter|map|fold|groupingBy|let|apply|run|also)\s*\{/
      ),
      cSpec(
        'kt:extensions',
        'Extension functions',
        'syntax',
        'advanced',
        ['fun', 'this'],
        ['.', ':', '(', ')'],
        /\bfun\s+[A-Z]\w*(?:<[^>]+>)?\.\w+\s*\(/
      ),
      cSpec(
        'kt:coroutines',
        'Coroutines & suspend',
        'advanced',
        'advanced',
        ['suspend', 'fun', 'Flow'],
        ['(', ')', '<', '>'],
        /\b(suspend\s+fun|Flow<|coroutineScope|async\s*\{)/
      ),
    ],
  },

  swift: {
    language: 'swift',
    formattingNote: '4-space indentation, let over var, explicit guard early exits.',
    defaultIndent: 'spaces-4',
    keywords: [
      'func',
      'let',
      'var',
      'struct',
      'class',
      'enum',
      'protocol',
      'extension',
      'guard',
      'if',
      'switch',
      'case',
      'return',
      'throws',
      'async',
      'await',
    ],
    operators: ['->', '?.', '??', '...', '..<', '==', '!=', '&&', '||'],
    constructs: [
      cSpec(
        'swift:optionals-guard',
        'Optionals & guard let',
        'syntax',
        'beginner',
        ['guard', 'let', 'if', 'nil'],
        ['?', '??', '!', '{', '}'],
        /\b(guard\s+let|if\s+let|\?\?)/
      ),
      cSpec(
        'swift:protocols-structs',
        'Structs, protocols & extensions',
        'oop',
        'intermediate',
        ['struct', 'protocol', 'extension'],
        [':', '{', '}'],
        /\b(protocol\s+\w+|extension\s+\w+|struct\s+\w+:)/
      ),
      cSpec(
        'swift:enums-switch',
        'Enums with associated values',
        'data-structures',
        'intermediate',
        ['enum', 'case', 'switch'],
        ['(', ')', ':'],
        /\benum\s+\w+/
      ),
      cSpec(
        'swift:closures',
        'Trailing closures & maps',
        'functional',
        'intermediate',
        ['map', 'filter', 'reduce'],
        ['$', '{', '}'],
        /\.(map|filter|compactMap|reduce)\s*\{|\$0\b/
      ),
      cSpec(
        'swift:async-throws',
        'Async/await & throws',
        'advanced',
        'advanced',
        ['async', 'await', 'throws', 'try', 'catch'],
        ['->', '(', ')'],
        /\b(async\s+throws|try\s+await|throws\s*->)/
      ),
    ],
  },

  php: {
    language: 'php',
    formattingNote:
      '4-space indentation, <?php header, dollar-prefixed variables, typed signatures.',
    defaultIndent: 'spaces-4',
    keywords: [
      'function',
      'return',
      'if',
      'else',
      'foreach',
      'as',
      'class',
      'readonly',
      'public',
      'private',
      'match',
      'namespace',
      'use',
      'try',
      'catch',
      'fn',
    ],
    operators: ['$', '->', '=>', '::', '??', '===', '!==', '.', '&&', '||'],
    constructs: [
      cSpec(
        'php:variables-funcs',
        'Typed functions & arrays',
        'functions',
        'beginner',
        ['function', 'array', 'return'],
        ['$', '=>', ':', ';'],
        /\bfunction\s+\w+\s*\(/
      ),
      cSpec(
        'php:oop-readonly',
        'Classes & readonly props',
        'oop',
        'intermediate',
        ['class', 'readonly', 'public', '__construct'],
        ['$this', '->', '{', '}'],
        /\b(readonly\s+class|class\s+\w+|public\s+function\s+__construct)/
      ),
      cSpec(
        'php:match-arrows',
        'Match & arrow functions',
        'functional',
        'intermediate',
        ['match', 'fn', 'default'],
        ['=>', '(', ')', '$'],
        /\b(match\s*\(|fn\s*\()/
      ),
      cSpec(
        'php:namespaces',
        'Namespaces & exceptions',
        'syntax',
        'advanced',
        ['namespace', 'use', 'try', 'catch', 'throw'],
        ['\\', ';', '$'],
        /\b(namespace\s+|use\s+\w+\\|try\s*\{)/
      ),
    ],
  },

  ruby: {
    language: 'ruby',
    formattingNote: '2-space indentation, snake_case methods, end-terminated blocks.',
    defaultIndent: 'spaces-2',
    keywords: [
      'def',
      'end',
      'class',
      'module',
      'include',
      'if',
      'unless',
      'else',
      'return',
      'begin',
      'rescue',
      'ensure',
      'do',
      'yield',
    ],
    operators: ['|', '=>', ':', '==', '&&', '||', '..', '?', '@'],
    constructs: [
      cSpec(
        'ruby:methods-kwargs',
        'Methods & keyword args',
        'functions',
        'beginner',
        ['def', 'end', 'return'],
        [':', '(', ')'],
        /\bdef\s+\w+\s*\([^)]*:/
      ),
      cSpec(
        'ruby:blocks-enum',
        'Blocks & Enumerable',
        'functional',
        'intermediate',
        ['each', 'map', 'select', 'reduce', 'do'],
        ['{', '}', '|'],
        /\.(each|map|select|reject|reduce|group_by)\s*[{d]/
      ),
      cSpec(
        'ruby:classes-modules',
        'Classes, modules & mixins',
        'oop',
        'intermediate',
        ['class', 'module', 'include', 'attr_reader'],
        ['@', ':'],
        /\b(module\s+\w+|class\s+\w+|include\s+\w+)/
      ),
      cSpec(
        'ruby:rescue',
        'Begin, rescue & ensure',
        'syntax',
        'intermediate',
        ['begin', 'rescue', 'ensure', 'raise'],
        ['=>'],
        /\b(rescue\b|ensure\b|raise\b)/
      ),
      cSpec(
        'ruby:lambdas',
        'Lambdas & procs',
        'advanced',
        'advanced',
        ['lambda', 'yield', 'call'],
        ['->', '{', '}', '|', '&'],
        /(->\s*\(|\blambda\b|\byield\b)/
      ),
    ],
  },

  sql: {
    language: 'sql',
    formattingNote: '2-space clause indentation, uppercase SQL keywords, trailing semicolon.',
    defaultIndent: 'spaces-2',
    keywords: [
      'SELECT',
      'FROM',
      'WHERE',
      'JOIN',
      'LEFT',
      'INNER',
      'GROUP',
      'BY',
      'HAVING',
      'ORDER',
      'LIMIT',
      'WITH',
      'AS',
      'CASE',
      'WHEN',
      'THEN',
      'END',
      'CREATE',
      'TABLE',
      'UPDATE',
      'OVER',
      'PARTITION',
    ],
    operators: ['=', '<>', '!=', '<=', '>=', '(', ')', ',', ';', '.', '*'],
    constructs: [
      cSpec(
        'sql:select-filter',
        'SELECT, WHERE & ORDER BY',
        'syntax',
        'beginner',
        ['SELECT', 'FROM', 'WHERE', 'ORDER', 'BY'],
        ['=', ',', ';'],
        /\bSELECT\b[\s\S]*\bFROM\b/i
      ),
      cSpec(
        'sql:aggregates',
        'GROUP BY & HAVING',
        'data-structures',
        'intermediate',
        ['GROUP', 'BY', 'HAVING', 'COUNT', 'SUM', 'AVG', 'MAX'],
        ['(', ')', ','],
        /\bGROUP\s+BY\b|\bHAVING\b/i
      ),
      cSpec(
        'sql:joins-case',
        'JOINs & CASE expressions',
        'control-flow',
        'intermediate',
        ['JOIN', 'ON', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END'],
        ['=', '.'],
        /\b(JOIN\b|CASE\b)/i
      ),
      cSpec(
        'sql:ddl-dml',
        'DDL & mutations',
        'stdlib',
        'intermediate',
        ['CREATE', 'TABLE', 'INSERT', 'UPDATE', 'DELETE', 'CHECK', 'DEFAULT'],
        ['(', ')', ',', ';'],
        /\b(CREATE\s+TABLE|UPDATE\s+\w+|INSERT\s+INTO|CREATE\s+(?:UNIQUE\s+)?INDEX)\b/i
      ),
      cSpec(
        'sql:cte-window',
        'CTEs & window functions',
        'advanced',
        'advanced',
        ['WITH', 'AS', 'OVER', 'PARTITION', 'BY', 'ROW_NUMBER', 'RANK'],
        ['(', ')', ','],
        /\b(WITH\s+\w+\s+AS\s*\(|OVER\s*\()/i
      ),
    ],
  },

  bash: {
    language: 'bash',
    formattingNote: '2-space indentation, double-quoted expansions, explicit error exits.',
    defaultIndent: 'spaces-2',
    keywords: [
      'if',
      'then',
      'elif',
      'else',
      'fi',
      'for',
      'in',
      'do',
      'done',
      'while',
      'case',
      'esac',
      'local',
      'return',
      'exit',
      'trap',
      'set',
    ],
    operators: ['$', '||', '&&', '|', '>', '>>', '>&', '=~', '!=', '=='],
    constructs: [
      cSpec(
        'bash:conditionals-loops',
        'Loops & test expressions',
        'control-flow',
        'beginner',
        ['if', 'then', 'fi', 'for', 'do', 'done'],
        ['$', '[', ']', ';'],
        /\b(if\s+\[|if\s+\(\(|for\s+\w+\s+in)\b/
      ),
      cSpec(
        'bash:functions-local',
        'Functions & local vars',
        'functions',
        'beginner',
        ['local', 'return'],
        ['$', '(', ')', '{', '}'],
        /\w+\s*\(\)\s*\{|\blocal\s+\w+/
      ),
      cSpec(
        'bash:expansion-arrays',
        'Parameter expansion & arrays',
        'syntax',
        'intermediate',
        ['declare', 'for'],
        ['$', '{', '}', '(', ')', ':'],
        /\$\{[^}]+\}|=\([^)]*\)/
      ),
      cSpec(
        'bash:pipelines',
        'Pipelines & redirection',
        'stdlib',
        'intermediate',
        ['grep', 'awk', 'sed', 'sort', 'uniq'],
        ['|', '>', '&', '\\'],
        /\|\s*\w+|>&\d|2>/
      ),
      cSpec(
        'bash:strict-traps',
        'Strict mode, traps & getopts',
        'advanced',
        'advanced',
        ['set', 'trap', 'getopts', 'case', 'esac'],
        ['-', ':', '$'],
        /\b(set\s+-[euo]+|trap\s+|getopts\s+)/
      ),
    ],
  },

  html: {
    language: 'html',
    formattingNote: '2-space indentation, double-quoted attributes, semantic elements.',
    defaultIndent: 'spaces-2',
    keywords: [
      'header',
      'main',
      'section',
      'article',
      'nav',
      'footer',
      'form',
      'label',
      'input',
      'button',
      'table',
      'dialog',
      'template',
      'aria-label',
      'role',
    ],
    operators: ['<', '>', '</', '/>', '=', '"', '&amp;'],
    constructs: [
      cSpec(
        'html:landmarks',
        'Semantic landmarks',
        'syntax',
        'beginner',
        ['header', 'main', 'section', 'article', 'nav', 'footer'],
        ['<', '>', '/'],
        /<(header|main|section|article|nav|footer)\b/
      ),
      cSpec(
        'html:forms-a11y',
        'Forms & accessibility',
        'stdlib',
        'intermediate',
        ['form', 'label', 'input', 'button', 'fieldset', 'legend', 'aria-label'],
        ['=', '"', '<', '>'],
        /<(form|fieldset|label|input|select)\b|aria-\w+=/
      ),
      cSpec(
        'html:tables-media',
        'Data tables & media',
        'data-structures',
        'intermediate',
        ['table', 'thead', 'tbody', 'th', 'td', 'figure', 'picture'],
        ['<', '>', '"'],
        /<(table|figure|picture|caption)\b/
      ),
      cSpec(
        'html:interactive',
        'Dialog, details & template',
        'advanced',
        'advanced',
        ['dialog', 'details', 'summary', 'template'],
        ['<', '>', '='],
        /<(dialog|details|summary|template)\b/
      ),
    ],
  },

  css: {
    language: 'css',
    formattingNote: '2-space indentation, trailing semicolons, custom properties for tokens.',
    defaultIndent: 'spaces-2',
    keywords: [
      'display',
      'grid',
      'flex',
      'var',
      'calc',
      'clamp',
      'media',
      'container',
      'keyframes',
      'has',
      'is',
      'prefers-reduced-motion',
    ],
    operators: [':', ';', '{', '}', '--', '@', '>', '~', '[', ']'],
    constructs: [
      cSpec(
        'css:layout-flex-grid',
        'Flexbox & Grid layout',
        'data-structures',
        'beginner',
        ['display', 'flex', 'grid', 'gap'],
        [':', ';', '{', '}'],
        /\bdisplay\s*:\s*(grid|inline-grid|flex|inline-flex)\b/
      ),
      cSpec(
        'css:tokens-functions',
        'Custom props & math funcs',
        'syntax',
        'intermediate',
        ['var', 'calc', 'clamp', 'minmax'],
        ['--', '(', ')', ':'],
        /(--[a-z][\w-]*\s*:|var\(--|clamp\(|calc\()/
      ),
      cSpec(
        'css:selectors',
        'Relational & attribute selectors',
        'operators',
        'intermediate',
        ['has', 'is', 'not', 'invalid'],
        ['[', ']', '>', '~', ':'],
        /(\[[^\]]+=|:(has|is|where|not|focus-visible)\()/
      ),
      cSpec(
        'css:queries-motion',
        'Media, container & keyframes',
        'advanced',
        'advanced',
        ['media', 'container', 'keyframes', 'supports'],
        ['@', '{', '}', ':'],
        /@(media|container|keyframes|supports)\b/
      ),
    ],
  },

  json: {
    language: 'json',
    formattingNote: '2-space indentation, double-quoted keys/strings, no trailing commas.',
    defaultIndent: 'spaces-2',
    keywords: ['true', 'false', 'null'],
    operators: ['{', '}', '[', ']', ':', ',', '"'],
    constructs: [
      cSpec(
        'json:objects-arrays',
        'Objects, arrays & primitives',
        'data-structures',
        'beginner',
        ['true', 'false', 'null'],
        ['{', '}', '[', ']', ':', ','],
        /^\s*\{[\s\S]*\}\s*$/
      ),
      cSpec(
        'json:nested-config',
        'Nested configuration',
        'syntax',
        'intermediate',
        ['true', 'false', 'null'],
        ['{', '}', ':', ','],
        /":\s*\{[\s\S]*":\s*[[{]/
      ),
      cSpec(
        'json:schema-patterns',
        'JSON Schema & escapes',
        'advanced',
        'advanced',
        ['type', 'properties', 'required', 'pattern'],
        ['$', '^', '\\', '[', ']'],
        /("\$schema"|"properties"|"required"|"pattern"|\\\\)/
      ),
    ],
  },
};

export function getLanguageCoverageSpec(language: CodeLanguageId): LanguageCoverageSpec {
  return LANGUAGE_SPECS[language];
}

export function getAllLanguageCoverageSpecs(): readonly LanguageCoverageSpec[] {
  return Object.values(LANGUAGE_SPECS);
}

export function getConstructsForLanguage(
  language: CodeLanguageId,
  difficulty?: CodeDifficulty
): readonly ConstructSpec[] {
  const spec = LANGUAGE_SPECS[language];
  if (!difficulty) return spec.constructs;
  return spec.constructs.filter((c) => c.difficulty === difficulty);
}

export function detectConstructsInCode(language: CodeLanguageId, code: string): string[] {
  const spec = LANGUAGE_SPECS[language];
  const matched: string[] = [];
  for (const item of spec.constructs) {
    if (item.pattern.test(code)) {
      matched.push(item.id);
    }
  }
  return matched;
}

export function getExerciseConstructIds(exercise: CodeExercise): readonly string[] {
  if (exercise.constructIds && exercise.constructIds.length > 0) {
    return exercise.constructIds;
  }
  return detectConstructsInCode(exercise.language, exercise.code);
}

export function measureConstructCoverage(
  language: CodeLanguageId,
  exercises: readonly CodeExercise[]
): LanguageConstructCoverageReport {
  const spec = LANGUAGE_SPECS[language];
  const coveredSet = new Set<string>();
  const categoriesSet = new Set<ConstructCategory>();
  const byDifficulty = { beginner: 0, intermediate: 0, advanced: 0 };
  const combinedParts: string[] = [];

  for (const ex of exercises) {
    byDifficulty[ex.difficulty] += 1;
    combinedParts.push(ex.code);
    for (const id of getExerciseConstructIds(ex)) {
      coveredSet.add(id);
    }
  }

  const combined = combinedParts.join('\n');
  const constructsCovered: string[] = [];
  const constructsMissing: string[] = [];
  for (const c of spec.constructs) {
    if (coveredSet.has(c.id)) {
      constructsCovered.push(c.id);
      categoriesSet.add(c.category);
    } else {
      constructsMissing.push(c.id);
    }
  }

  const keywordsCovered = spec.keywords.filter((kw) => tokenPresent(combined, kw));
  const keywordsMissing = spec.keywords.filter((kw) => !tokenPresent(combined, kw));
  const operatorsCovered = spec.operators.filter((op) => tokenPresent(combined, op));
  const operatorsMissing = spec.operators.filter((op) => !tokenPresent(combined, op));

  return {
    language,
    exerciseCount: exercises.length,
    totalConstructs: spec.constructs.length,
    constructsCovered,
    constructsMissing,
    constructCoverageRatio:
      spec.constructs.length > 0
        ? Math.round((constructsCovered.length / spec.constructs.length) * 1000) / 1000
        : 1,
    keywordsCovered,
    keywordsMissing,
    operatorsCovered,
    operatorsMissing,
    byDifficulty,
    categoriesCovered: [...categoriesSet].sort(),
  };
}
