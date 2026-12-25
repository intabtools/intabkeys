import { englishLanguage } from './text/en/index.ts';
import type { HumanLanguageDescriptor } from './types.ts';

const humanLanguages = new Map<string, HumanLanguageDescriptor>([
  [englishLanguage.id, englishLanguage],
]);

export function getHumanLanguage(id: string): HumanLanguageDescriptor | undefined {
  return humanLanguages.get(id);
}

export function listHumanLanguages(): readonly HumanLanguageDescriptor[] {
  return Array.from(humanLanguages.values());
}

export type {
  GeneratedTextPrompt,
  HumanLanguageDescriptor,
  TextAttribution,
  TextCategory,
  TextGenerationRequest,
  TextItem,
} from './types.ts';
