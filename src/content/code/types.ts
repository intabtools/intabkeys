import type { CodeDifficulty } from '../../core/index.ts';

export type CodeLanguageId =
  | 'c'
  | 'cpp'
  | 'python'
  | 'javascript'
  | 'typescript'
  | 'java'
  | 'csharp'
  | 'rust'
  | 'go'
  | 'kotlin'
  | 'swift'
  | 'php'
  | 'ruby'
  | 'sql'
  | 'bash'
  | 'html'
  | 'css'
  | 'json';

export type CodeLanguageSelection = CodeLanguageId | 'mixed';

export type CodeIndentStyle = 'spaces-2' | 'spaces-4' | 'tabs';

export type CodeExerciseCategory =
  | 'variables'
  | 'functions'
  | 'control-flow'
  | 'collections'
  | 'types'
  | 'error-handling'
  | 'utility'
  | 'markup'
  | 'syntax';

export interface CodeExercise {
  readonly id: string;
  readonly language: CodeLanguageId;
  readonly title: string;
  readonly difficulty: CodeDifficulty;
  readonly category: CodeExerciseCategory;
  readonly indentStyle: CodeIndentStyle;
  readonly code: string;
  readonly license: 'original';
}

export interface CodeLanguageDescriptor {
  readonly id: CodeLanguageId;
  readonly name: string;
  readonly group: 'Systems' | 'Scripting & Web' | 'JVM, .NET & Mobile' | 'Data, Shell & Markup';
  readonly hljsGrammar: string;
  readonly defaultIndent: CodeIndentStyle;
  readonly exercises: readonly CodeExercise[];
}
