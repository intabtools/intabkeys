import type { CodeIndentStyle, CodeLanguageId, CodeLanguageSelection } from './types.ts';

export interface CodeLanguageMeta {
  readonly id: CodeLanguageId;
  readonly name: string;
  readonly group: 'Systems' | 'Scripting & Web' | 'JVM, .NET & Mobile' | 'Data, Shell & Markup';
  readonly hljsGrammar: string;
  readonly defaultIndent: CodeIndentStyle;
}

export const CODE_LANGUAGE_GROUPS: readonly CodeLanguageMeta['group'][] = [
  'Systems',
  'Scripting & Web',
  'JVM, .NET & Mobile',
  'Data, Shell & Markup',
];

export const CODE_LANGUAGE_META: readonly CodeLanguageMeta[] = [
  { id: 'c', name: 'C', group: 'Systems', hljsGrammar: 'c', defaultIndent: 'spaces-4' },
  { id: 'cpp', name: 'C++', group: 'Systems', hljsGrammar: 'cpp', defaultIndent: 'spaces-4' },
  { id: 'rust', name: 'Rust', group: 'Systems', hljsGrammar: 'rust', defaultIndent: 'spaces-4' },
  { id: 'go', name: 'Go', group: 'Systems', hljsGrammar: 'go', defaultIndent: 'tabs' },
  {
    id: 'python',
    name: 'Python',
    group: 'Scripting & Web',
    hljsGrammar: 'python',
    defaultIndent: 'spaces-4',
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    group: 'Scripting & Web',
    hljsGrammar: 'javascript',
    defaultIndent: 'spaces-2',
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    group: 'Scripting & Web',
    hljsGrammar: 'typescript',
    defaultIndent: 'spaces-2',
  },
  {
    id: 'php',
    name: 'PHP',
    group: 'Scripting & Web',
    hljsGrammar: 'php',
    defaultIndent: 'spaces-4',
  },
  {
    id: 'ruby',
    name: 'Ruby',
    group: 'Scripting & Web',
    hljsGrammar: 'ruby',
    defaultIndent: 'spaces-2',
  },
  {
    id: 'java',
    name: 'Java',
    group: 'JVM, .NET & Mobile',
    hljsGrammar: 'java',
    defaultIndent: 'spaces-4',
  },
  {
    id: 'csharp',
    name: 'C#',
    group: 'JVM, .NET & Mobile',
    hljsGrammar: 'csharp',
    defaultIndent: 'spaces-4',
  },
  {
    id: 'kotlin',
    name: 'Kotlin',
    group: 'JVM, .NET & Mobile',
    hljsGrammar: 'kotlin',
    defaultIndent: 'spaces-4',
  },
  {
    id: 'swift',
    name: 'Swift',
    group: 'JVM, .NET & Mobile',
    hljsGrammar: 'swift',
    defaultIndent: 'spaces-4',
  },
  {
    id: 'sql',
    name: 'SQL',
    group: 'Data, Shell & Markup',
    hljsGrammar: 'sql',
    defaultIndent: 'spaces-2',
  },
  {
    id: 'bash',
    name: 'Bash',
    group: 'Data, Shell & Markup',
    hljsGrammar: 'bash',
    defaultIndent: 'spaces-2',
  },
  {
    id: 'html',
    name: 'HTML',
    group: 'Data, Shell & Markup',
    hljsGrammar: 'xml',
    defaultIndent: 'spaces-2',
  },
  {
    id: 'css',
    name: 'CSS',
    group: 'Data, Shell & Markup',
    hljsGrammar: 'css',
    defaultIndent: 'spaces-2',
  },
  {
    id: 'json',
    name: 'JSON',
    group: 'Data, Shell & Markup',
    hljsGrammar: 'json',
    defaultIndent: 'spaces-2',
  },
];

const META_MAP = new Map<CodeLanguageId, CodeLanguageMeta>(
  CODE_LANGUAGE_META.map((lang) => [lang.id, lang])
);

export function getCodeLanguagesMeta(): readonly CodeLanguageMeta[] {
  return CODE_LANGUAGE_META;
}

export function getCodeLanguageMeta(id: string): CodeLanguageMeta | undefined {
  return META_MAP.get(id as CodeLanguageId);
}

export function getCodeLanguageDisplayName(selection: CodeLanguageSelection): string {
  if (selection === 'mixed') return 'Mixed';
  return getCodeLanguageMeta(selection)?.name ?? selection;
}
