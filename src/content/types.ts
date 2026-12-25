import type { TextDifficulty, TextTestFormat } from '../core/index.ts';

export type TextCategory =
  | 'words'
  | 'sentences'
  | 'paragraphs'
  | 'quotes'
  | 'numbers'
  | 'punctuation'
  | 'symbols'
  | 'capitalization'
  | 'weak-keys'
  | 'custom';

export interface TextAttribution {
  readonly author: string;
  readonly source?: string;
  readonly license: 'original' | 'public-domain';
}

export interface TextItem {
  readonly id: string;
  readonly text: string;
  readonly difficulty: TextDifficulty;
  readonly attribution: TextAttribution;
}

export interface TextGenerationRequest {
  readonly language: string;
  readonly category: TextCategory;
  readonly format: TextTestFormat;
  readonly difficulty: TextDifficulty;
  readonly wordCount?: number;
  readonly durationSeconds?: number;
  readonly includeNumbers: boolean;
  readonly includePunctuation: boolean;
  readonly includeSymbols: boolean;
  readonly includeCapitalization?: boolean;
  readonly customText?: string;
  readonly weakChars?: readonly string[];
  readonly seed?: number;
}

export interface GeneratedTextPrompt {
  readonly text: string;
  readonly attribution: TextAttribution | null;
  readonly itemId: string | null;
  readonly isMultiline: boolean;
}

export interface HumanLanguageDescriptor {
  readonly id: string;
  readonly name: string;
  readonly nativeName: string;
  readonly categories: readonly TextCategory[];
  generate(request: TextGenerationRequest): GeneratedTextPrompt;
}
