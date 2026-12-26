export {
  getCaretPosition,
  getLeadingIndentAt,
  graphemesEqual,
  isSymbolGrapheme,
  isWhitespaceGrapheme,
  normalizeLineEndings,
  parseTargetText,
  splitGraphemes,
} from './text.ts';
export type { ParsedTarget } from './text.ts';
export type {
  CaretPosition,
  CellStatus,
  CharacterState,
  CompletionReason,
  InputResult,
  PauseReason,
  ScoringCounters,
  ScoringMetrics,
  SessionSnapshot,
  SessionStatus,
  TargetGrapheme,
  WeakCharEntry,
} from './types.ts';
