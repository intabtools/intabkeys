export type CellStatus = 'untyped' | 'correct' | 'incorrect';

export interface TargetGrapheme {
  readonly index: number;
  readonly value: string;
  readonly line: number;
  readonly column: number;
  readonly isNewline: boolean;
  readonly isWhitespace: boolean;
  readonly isSymbol: boolean;
}

export interface CharacterState {
  readonly index: number;
  readonly expected: string;
  readonly typed: string | null;
  readonly status: CellStatus;
  readonly wasCorrected: boolean;
  readonly isAssisted: boolean;
  readonly extras: readonly string[];
}

export interface CaretPosition {
  readonly index: number;
  readonly line: number;
  readonly column: number;
}

export interface WeakCharEntry {
  readonly char: string;
  readonly attempts: number;
  readonly errors: number;
  readonly errorRate: number;
}

export interface ScoringCounters {
  readonly correctChars: number;
  readonly incorrectChars: number;
  readonly extraChars: number;
  readonly uncorrectedErrors: number;
  readonly correctedErrors: number;
  readonly assistedChars: number;
  readonly totalManualInserted: number;
  readonly correctManualAttempts: number;
  readonly incorrectManualAttempts: number;
  readonly totalManualAttempts: number;
  readonly symbolAttempts: number;
  readonly symbolCorrectAttempts: number;
}

export interface ScoringMetrics {
  readonly wpm: number;
  readonly rawWpm: number;
  readonly cpm: number;
  readonly accuracy: number;
  readonly symbolAccuracy: number | null;
  readonly consistency: number | null;
  readonly activeElapsedMs: number;
  readonly isTooShort: boolean;
  readonly counters: ScoringCounters;
}

export type SessionStatus = 'idle' | 'active' | 'paused' | 'completed' | 'cancelled';

export type PauseReason = 'manual' | 'inactivity' | null;

export type CompletionReason = 'target-reached' | 'time-limit' | 'manual' | 'cancelled' | null;

export interface InputResult {
  readonly accepted: boolean;
  readonly reason?:
    | 'session-finished'
    | 'session-paused'
    | 'time-limit-reached'
    | 'empty-input'
    | 'stop-on-error'
    | 'backspace-disabled'
    | 'word-boundary'
    | 'at-start'
    | 'tab-ignored'
    | 'assist-mismatch'
    | 'extra-limit'
    | 'pause-not-allowed'
    | 'not-active'
    | 'not-paused';
  readonly processedCount?: number;
  readonly snapshot: SessionSnapshot;
}

export interface SessionSnapshot {
  readonly config: import('../validation/config.ts').PracticeConfig;
  readonly sessionId: number;
  readonly status: SessionStatus;
  readonly completionReason: CompletionReason;
  readonly targetLength: number;
  readonly lineCount: number;
  readonly caret: CaretPosition;
  readonly progress: number;
  readonly remainingMs: number | null;
  readonly wasPaused: boolean;
  readonly pauseReason: PauseReason;
  readonly wasAutoPaused: boolean;
  readonly wasManuallyPaused: boolean;
  readonly pausedDurationMs: number;
  readonly personalBestKey: string;
  readonly personalBestEligible: boolean;
  readonly metrics: ScoringMetrics;
  readonly charStats: Readonly<
    Record<string, { readonly attempts: number; readonly errors: number }>
  >;
}
