import { MAX_CONSISTENCY_BUCKETS, computeScoringMetrics } from '../scoring/metrics.ts';
import { SessionTimer, type MonotonicClock } from '../timing/clock.ts';
import {
  getCaretPosition,
  getLeadingIndentAt,
  graphemesEqual,
  isSymbolGrapheme,
  parseTargetText,
  splitGraphemes,
  type ParsedTarget,
} from '../typing/text.ts';
import type {
  CellStatus,
  CharacterState,
  CompletionReason,
  InputResult,
  PauseReason,
  ScoringCounters,
  SessionSnapshot,
  SessionStatus,
  TargetGrapheme,
} from '../typing/types.ts';
import {
  getAutoPauseThresholdMs,
  getPersonalBestKey,
  getTimeLimitMs,
  isPauseAllowed,
  isPersonalBestEligible,
  validatePracticeConfig,
  type PracticeConfig,
} from '../validation/config.ts';

export const MAX_EXTRAS_PER_SLOT = 20;

interface InternalCell {
  typed: string | null;
  status: CellStatus;
  hadError: boolean;
  wasCorrected: boolean;
  isAssisted: boolean;
}

interface MutableCharStat {
  attempts: number;
  errors: number;
}

export interface SessionEngineOptions {
  readonly config: PracticeConfig;
  readonly targetText: string;
  readonly clock: MonotonicClock;
}

export class TypingSessionEngine {
  private readonly config: PracticeConfig;
  private readonly personalBestKey: string;
  private readonly timeLimitMs: number | null;
  private readonly autoPauseMs: number | null;
  private readonly pausePermitted: boolean;
  private readonly clock: MonotonicClock;
  private readonly timer: SessionTimer;
  private readonly target: ParsedTarget;
  private readonly freeZen: boolean;

  private sessionId = 1;
  private status: SessionStatus = 'idle';
  private pauseReason: PauseReason = null;
  private wasAutoPaused = false;
  private wasManuallyPaused = false;
  private lastInputAtMs: number | null = null;
  private completionReason: CompletionReason = null;
  private frozenSnapshot: SessionSnapshot | null = null;

  private cells: InternalCell[] = [];
  private extrasBySlot: Map<number, string[]> = new Map();
  private readonly assistedZenIndices = new Set<number>();
  private freeBuffer: string[] = [];
  private freeLine = 0;
  private freeCol = 0;
  private caretIndex = 0;

  // Incremental counters (updated in O(1) per grapheme)
  private correctChars = 0;
  private incorrectChars = 0;
  private extraChars = 0;
  private correctedErrors = 0;
  private assistedChars = 0;
  private totalManualInserted = 0;
  private correctManualAttempts = 0;
  private incorrectManualAttempts = 0;
  private symbolAttempts = 0;
  private symbolCorrectAttempts = 0;

  private charStats: Map<string, MutableCharStat> = new Map();
  private secondBuckets: number[] = [];

  constructor(options: SessionEngineOptions) {
    const validation = validatePracticeConfig(options.config);
    if (!validation.ok) {
      const details = validation.errors.map((e) => `${e.field}: ${e.message}`).join('; ');
      throw new Error(`Invalid practice configuration: ${details}`);
    }

    this.config = Object.freeze({
      ...validation.value,
      behavior: Object.freeze(validation.value.behavior),
    });
    this.personalBestKey = getPersonalBestKey(this.config);
    this.timeLimitMs = getTimeLimitMs(this.config);
    this.autoPauseMs = getAutoPauseThresholdMs(this.config);
    this.pausePermitted = isPauseAllowed(this.config.format);
    this.clock = options.clock;
    this.timer = new SessionTimer(options.clock);

    this.target = parseTargetText(options.targetText);
    this.freeZen = this.config.format === 'zen' && this.target.graphemes.length === 0;

    if (!this.freeZen && this.target.graphemes.length === 0) {
      throw new Error('Target text must be non-empty for non-zen sessions.');
    }

    this.resetBuffers();
  }

  private resetBuffers(): void {
    this.status = 'idle';
    this.pauseReason = null;
    this.wasAutoPaused = false;
    this.wasManuallyPaused = false;
    this.lastInputAtMs = null;
    this.completionReason = null;
    this.frozenSnapshot = null;
    this.caretIndex = 0;

    this.cells = this.target.graphemes.map(() => ({
      typed: null,
      status: 'untyped',
      hadError: false,
      wasCorrected: false,
      isAssisted: false,
    }));
    this.extrasBySlot.clear();
    this.freeBuffer = [];
    this.assistedZenIndices.clear();
    this.freeLine = 0;
    this.freeCol = 0;

    this.correctChars = 0;
    this.incorrectChars = 0;
    this.extraChars = 0;
    this.correctedErrors = 0;
    this.assistedChars = 0;
    this.totalManualInserted = 0;
    this.correctManualAttempts = 0;
    this.incorrectManualAttempts = 0;
    this.symbolAttempts = 0;
    this.symbolCorrectAttempts = 0;

    this.charStats.clear();
    this.secondBuckets = [];
    this.timer.reset();
  }

  get currentSessionId(): number {
    return this.sessionId;
  }

  get currentStatus(): SessionStatus {
    return this.status;
  }

  getSnapshot(): SessionSnapshot {
    if (this.frozenSnapshot) {
      return this.frozenSnapshot;
    }
    return this.buildSnapshot();
  }

  /** Returns cloned, frozen character cells for an optional slice [start, end). */
  getCells(
    start = 0,
    end = this.freeZen ? this.freeBuffer.length : this.cells.length
  ): readonly CharacterState[] {
    if (this.freeZen) {
      const safeStart = Math.max(0, start);
      const safeEnd = Math.min(this.freeBuffer.length, end);
      const slice: CharacterState[] = [];
      for (let i = safeStart; i < safeEnd; i += 1) {
        const ch = this.freeBuffer[i] as string;
        slice.push(
          Object.freeze({
            index: i,
            expected: ch,
            typed: ch,
            status: 'correct',
            wasCorrected: false,
            isAssisted: this.assistedZenIndices.has(i),
            extras: Object.freeze([]),
          })
        );
      }
      return Object.freeze(slice);
    }

    const safeStart = Math.max(0, start);
    const safeEnd = Math.min(this.cells.length, end);
    const out: CharacterState[] = [];
    for (let i = safeStart; i < safeEnd; i += 1) {
      const targetCell = this.target.graphemes[i] as TargetGrapheme;
      const cell = this.cells[i] as InternalCell;
      const extras = this.extrasBySlot.get(i);
      out.push(
        Object.freeze({
          index: i,
          expected: targetCell.value,
          typed: cell.typed,
          status: cell.status,
          wasCorrected: cell.wasCorrected,
          isAssisted: cell.isAssisted,
          extras: Object.freeze(extras ? [...extras] : []),
        })
      );
    }
    return Object.freeze(out);
  }

  tick(): SessionSnapshot {
    if (this.isTerminal()) {
      return this.frozenSnapshot as SessionSnapshot;
    }
    if (this.status === 'active' && this.hasExceededTimeLimit()) {
      return this.finalize('completed', 'time-limit');
    }
    if (this.status === 'active') {
      this.maybeAutoPause();
    }
    return this.buildSnapshot();
  }

  pause(): InputResult {
    if (this.isTerminal()) {
      return this.rejected('session-finished');
    }
    if (!this.pausePermitted) {
      return this.rejected('pause-not-allowed');
    }
    if (this.status !== 'active') {
      return this.rejected('not-active');
    }
    this.timer.pause();
    this.status = 'paused';
    this.pauseReason = 'manual';
    this.wasManuallyPaused = true;
    return { accepted: true, snapshot: this.buildSnapshot() };
  }

  resume(): InputResult {
    if (this.isTerminal()) {
      return this.rejected('session-finished');
    }
    if (this.status !== 'paused') {
      return this.rejected('not-paused');
    }
    this.timer.resume();
    this.status = 'active';
    this.pauseReason = null;
    this.lastInputAtMs = this.clock.now();
    return { accepted: true, snapshot: this.buildSnapshot() };
  }

  complete(): SessionSnapshot {
    if (this.isTerminal()) {
      return this.frozenSnapshot as SessionSnapshot;
    }
    if (this.status === 'active' && this.hasExceededTimeLimit()) {
      return this.finalize('completed', 'time-limit');
    }
    return this.finalize('completed', 'manual');
  }

  cancel(): SessionSnapshot {
    if (this.isTerminal()) {
      return this.frozenSnapshot as SessionSnapshot;
    }
    if (this.status === 'active' && this.hasExceededTimeLimit()) {
      return this.finalize('completed', 'time-limit');
    }
    return this.finalize('cancelled', 'cancelled');
  }

  restart(): SessionSnapshot {
    this.sessionId += 1;
    this.resetBuffers();
    return this.buildSnapshot();
  }

  /** Accepts manual committed text (supports single keystrokes, Unicode graphemes, and committed IME text). */
  processText(rawText: string): InputResult {
    if (this.isTerminal()) {
      return this.rejected('session-finished');
    }
    this.prepareForTypingInput(rawText.length > 0);
    if (this.status === 'paused') {
      return this.rejected('session-paused');
    }
    if (this.status === 'active' && this.hasExceededTimeLimit()) {
      this.finalize('completed', 'time-limit');
      return this.rejected('time-limit-reached');
    }

    const graphemes = splitGraphemes(rawText);
    if (graphemes.length === 0) {
      return this.rejected('empty-input');
    }

    this.ensureStarted();
    this.lastInputAtMs = this.clock.now();

    let processedCount = 0;
    let lastRejection: InputResult['reason'] | undefined;

    for (const grapheme of graphemes) {
      if (this.isTerminal()) break;
      if (this.freeZen) {
        this.applyFreeZenGrapheme(grapheme);
        processedCount += 1;
        continue;
      }

      const result = this.applyTargetGrapheme(grapheme);
      if (result === 'ok') {
        processedCount += 1;
        if (this.caretIndex >= this.target.graphemes.length) {
          this.finalize('completed', 'target-reached');
          break;
        }
      } else {
        lastRejection = result;
        if (result === 'stop-on-error') {
          break;
        }
      }
    }

    if (processedCount === 0 && lastRejection) {
      return this.rejected(lastRejection);
    }

    return {
      accepted: processedCount > 0,
      processedCount,
      reason: lastRejection,
      snapshot: this.getSnapshot(),
    };
  }

  /** Processes a Tab key press according to configured tabBehavior without inflating manual speed. */
  processTab(): InputResult {
    if (this.isTerminal()) {
      return this.rejected('session-finished');
    }
    this.prepareForTypingInput(this.config.behavior.tabBehavior !== 'ignore');
    if (this.status === 'paused') {
      return this.rejected('session-paused');
    }
    if (this.status === 'active' && this.hasExceededTimeLimit()) {
      this.finalize('completed', 'time-limit');
      return this.rejected('time-limit-reached');
    }

    const tabBehavior = this.config.behavior.tabBehavior;
    if (tabBehavior === 'ignore') {
      return this.rejected('tab-ignored');
    }

    if (this.freeZen) {
      this.ensureStarted();
      this.lastInputAtMs = this.clock.now();
      const text = tabBehavior === 'spaces-2' ? '  ' : tabBehavior === 'spaces-4' ? '    ' : '\t';
      this.applyFreeZenTab(text);
      return { accepted: true, processedCount: text.length, snapshot: this.getSnapshot() };
    }

    const targetCell = this.target.graphemes[this.caretIndex];
    if (!targetCell) {
      return this.rejected('session-finished');
    }

    if (tabBehavior === 'literal' || targetCell.value === '\t') {
      return this.processText('\t');
    }

    const width = tabBehavior === 'spaces-2' ? 2 : 4;
    if (targetCell.value !== ' ') {
      // Tab pressed when expected char is not whitespace counts as a regular mismatch on ' '.
      return this.processText('\t');
    }

    this.ensureStarted();
    this.lastInputAtMs = this.clock.now();
    // Single key press: first matching space is counted as 1 manual attempt; remainder are assisted.
    this.applyTargetGrapheme(' ');
    let assisted = 0;
    for (let i = 1; i < width && this.caretIndex < this.target.graphemes.length; i += 1) {
      const next = this.target.graphemes[this.caretIndex] as TargetGrapheme;
      if (next.value !== ' ') break;
      this.applyAssistedGrapheme();
      assisted += 1;
    }

    if (this.caretIndex >= this.target.graphemes.length) {
      this.finalize('completed', 'target-reached');
    }

    return { accepted: true, processedCount: 1 + assisted, snapshot: this.getSnapshot() };
  }

  /** Inserts automatically generated indentation/assistance that must match the upcoming target. */
  insertAssisted(rawText: string): InputResult {
    if (this.isTerminal()) {
      return this.rejected('session-finished');
    }
    if (this.status === 'paused') {
      return this.rejected('session-paused');
    }
    if (this.status === 'active' && this.hasExceededTimeLimit()) {
      this.finalize('completed', 'time-limit');
      return this.rejected('time-limit-reached');
    }
    if (this.freeZen) {
      return this.rejected('assist-mismatch');
    }

    const graphemes = splitGraphemes(rawText);
    if (graphemes.length === 0) {
      return this.rejected('empty-input');
    }

    // Validate full match before mutating so partial mismatched assists never corrupt state.
    for (let i = 0; i < graphemes.length; i += 1) {
      const targetCell = this.target.graphemes[this.caretIndex + i];
      if (!targetCell || !graphemesEqual(targetCell.value, graphemes[i] as string)) {
        return this.rejected('assist-mismatch');
      }
    }

    for (let i = 0; i < graphemes.length; i += 1) {
      this.applyAssistedGrapheme();
    }

    if (this.caretIndex >= this.target.graphemes.length) {
      this.finalize('completed', 'target-reached');
    }

    return {
      accepted: true,
      processedCount: graphemes.length,
      snapshot: this.getSnapshot(),
    };
  }

  /** Processes Backspace according to backspaceMode. Never counts as an inserted practice character. */
  processBackspace(): InputResult {
    if (this.isTerminal()) {
      return this.rejected('session-finished');
    }
    const currentExtras = this.extrasBySlot.get(this.caretIndex);
    const last = this.freeZen
      ? this.freeBuffer[this.caretIndex - 1]
      : this.target.graphemes[this.caretIndex - 1]?.value;
    const mode = this.config.behavior.backspaceMode;
    const atBoundary = mode === 'current-word' && (last === ' ' || last === '\n');
    const canDelete = !!currentExtras?.length || (this.caretIndex > 0 && !atBoundary);
    this.prepareForTypingInput(mode !== 'disabled' && canDelete);
    if (this.status === 'paused') {
      return this.rejected('session-paused');
    }
    if (this.status === 'active' && this.hasExceededTimeLimit()) {
      this.finalize('completed', 'time-limit');
      return this.rejected('time-limit-reached');
    }
    if (mode === 'disabled') return this.rejected('backspace-disabled');
    if (!canDelete) return this.rejected(atBoundary ? 'word-boundary' : 'at-start');
    if (this.status === 'active') this.lastInputAtMs = this.clock.now();

    if (this.freeZen) {
      this.freeBuffer.pop();
      this.caretIndex -= 1;
      if (this.assistedZenIndices.delete(this.caretIndex)) this.assistedChars -= 1;
      else this.correctChars -= 1;
      if (last === '\n') {
        this.freeLine = Math.max(0, this.freeLine - 1);
        let col = 0;
        for (let i = this.freeBuffer.length - 1; i >= 0 && this.freeBuffer[i] !== '\n'; i -= 1) {
          col += 1;
        }
        this.freeCol = col;
      } else {
        this.freeCol = Math.max(0, this.freeCol - 1);
      }
      return { accepted: true, processedCount: 1, snapshot: this.getSnapshot() };
    }

    // Delete extras at the caret before touching target cells.
    if (currentExtras && currentExtras.length > 0) {
      currentExtras.pop();
      if (currentExtras.length === 0) {
        this.extrasBySlot.delete(this.caretIndex);
      }
      this.extraChars -= 1;
      this.correctedErrors += 1;
      return { accepted: true, processedCount: 1, snapshot: this.getSnapshot() };
    }

    this.caretIndex -= 1;
    const cell = this.cells[this.caretIndex] as InternalCell;

    if (cell.status === 'incorrect') {
      this.incorrectChars -= 1;
      this.correctedErrors += 1;
    } else if (cell.status === 'correct') {
      if (cell.isAssisted) {
        this.assistedChars -= 1;
      } else {
        this.correctChars -= 1;
      }
    }

    cell.typed = null;
    cell.status = 'untyped';
    cell.isAssisted = false;
    cell.wasCorrected = false;

    return { accepted: true, processedCount: 1, snapshot: this.getSnapshot() };
  }

  private applyFreeZenGrapheme(grapheme: string): void {
    this.freeBuffer.push(grapheme);
    this.caretIndex += 1;
    this.correctChars += 1;
    this.totalManualInserted += 1;
    this.correctManualAttempts += 1;
    if (isSymbolGrapheme(grapheme)) {
      this.symbolAttempts += 1;
      this.symbolCorrectAttempts += 1;
    }
    this.recordSecondBucket(1);
    if (grapheme === '\n') {
      this.freeLine += 1;
      this.freeCol = 0;
    } else {
      this.freeCol += 1;
    }
  }

  private applyFreeZenTab(expanded: string): void {
    const parts = splitGraphemes(expanded);
    const first = parts[0] ?? '\t';
    this.applyFreeZenGrapheme(first);
    for (let i = 1; i < parts.length; i += 1) {
      const ch = parts[i] as string;
      this.assistedZenIndices.add(this.caretIndex);
      this.freeBuffer.push(ch);
      this.caretIndex += 1;
      this.assistedChars += 1;
      this.freeCol += 1;
    }
  }

  private applyTargetGrapheme(grapheme: string): 'ok' | 'stop-on-error' | 'extra-limit' {
    const expected = this.target.graphemes[this.caretIndex] as TargetGrapheme;
    const isMatch = graphemesEqual(grapheme, expected.value);

    // Extra characters at a word (' ') or line ('\n') boundary keep remaining text aligned.
    const isBoundaryExtra =
      !isMatch &&
      ((expected.value === ' ' && grapheme !== '\n') ||
        (expected.value === '\n' && grapheme !== '\n'));

    if (isBoundaryExtra) {
      if (this.config.behavior.errorBehavior === 'stop') {
        this.recordAttempt(expected, false);
        return 'stop-on-error';
      }
      const list = this.extrasBySlot.get(this.caretIndex) ?? [];
      if (list.length >= MAX_EXTRAS_PER_SLOT) {
        return 'extra-limit';
      }
      list.push(grapheme);
      this.extrasBySlot.set(this.caretIndex, list);
      this.extraChars += 1;
      this.totalManualInserted += 1;
      this.recordAttempt(expected, false);
      this.recordSecondBucket(1);
      return 'ok';
    }

    if (!isMatch && this.config.behavior.errorBehavior === 'stop') {
      const cell = this.cells[this.caretIndex] as InternalCell;
      cell.hadError = true;
      this.recordAttempt(expected, false);
      return 'stop-on-error';
    }

    const cell = this.cells[this.caretIndex] as InternalCell;
    cell.typed = grapheme;
    cell.isAssisted = false;
    this.totalManualInserted += 1;
    this.recordSecondBucket(1);

    if (isMatch) {
      cell.status = 'correct';
      cell.wasCorrected = cell.hadError;
      this.correctChars += 1;
      this.recordAttempt(expected, true);
    } else {
      cell.status = 'incorrect';
      cell.hadError = true;
      cell.wasCorrected = false;
      this.incorrectChars += 1;
      this.recordAttempt(expected, false);
    }

    this.caretIndex += 1;

    if (
      isMatch &&
      expected.isNewline &&
      this.config.mode === 'code' &&
      this.config.behavior.autoIndent
    ) {
      const indent = getLeadingIndentAt(this.target, this.caretIndex);
      for (let i = 0; i < indent.length; i += 1) this.applyAssistedGrapheme();
    }

    return 'ok';
  }

  private applyAssistedGrapheme(): void {
    const cell = this.cells[this.caretIndex] as InternalCell;
    const expected = this.target.graphemes[this.caretIndex] as TargetGrapheme;
    cell.typed = expected.value;
    cell.status = 'correct';
    cell.isAssisted = true;
    cell.wasCorrected = false;
    this.assistedChars += 1;
    this.caretIndex += 1;
  }

  private recordAttempt(expected: TargetGrapheme, isCorrect: boolean): void {
    if (isCorrect) {
      this.correctManualAttempts += 1;
    } else {
      this.incorrectManualAttempts += 1;
    }
    if (expected.isSymbol) {
      this.symbolAttempts += 1;
      if (isCorrect) {
        this.symbolCorrectAttempts += 1;
      }
    }
    const stat = this.charStats.get(expected.value) ?? { attempts: 0, errors: 0 };
    stat.attempts += 1;
    if (!isCorrect) {
      stat.errors += 1;
    }
    this.charStats.set(expected.value, stat);
  }

  private recordSecondBucket(count: number): void {
    const elapsedMs = this.timer.getActiveElapsedMs(this.timeLimitMs);
    const secondIndex = Math.floor(elapsedMs / 1000);
    if (secondIndex >= MAX_CONSISTENCY_BUCKETS) return;
    while (this.secondBuckets.length <= secondIndex) {
      this.secondBuckets.push(0);
    }
    this.secondBuckets[secondIndex] = (this.secondBuckets[secondIndex] ?? 0) + count;
  }

  private ensureStarted(): void {
    if (this.status === 'idle') {
      this.timer.start();
      this.lastInputAtMs = this.clock.now();
      this.status = 'active';
    }
  }

  private maybeAutoPause(): void {
    if (this.status !== 'active' || this.autoPauseMs === null || this.lastInputAtMs === null) {
      return;
    }
    const now = this.clock.now();
    if (now - this.lastInputAtMs >= this.autoPauseMs) {
      // Pause precisely at the threshold boundary so the pre-pause wait counts normally
      // while subsequent idle/background time is excluded from active typing duration.
      this.timer.pause(this.lastInputAtMs + this.autoPauseMs);
      this.status = 'paused';
      this.pauseReason = 'inactivity';
      this.wasAutoPaused = true;
    }
  }

  private prepareForTypingInput(canResume: boolean): void {
    if (this.status === 'active') {
      this.maybeAutoPause();
    }
    if (canResume && this.status === 'paused' && this.pauseReason === 'inactivity') {
      this.timer.resume();
      this.status = 'active';
      this.pauseReason = null;
      this.lastInputAtMs = this.clock.now();
    }
  }

  private hasExceededTimeLimit(): boolean {
    if (this.timeLimitMs === null) return false;
    return this.timer.getActiveElapsedMs() >= this.timeLimitMs;
  }

  private isTerminal(): boolean {
    return this.status === 'completed' || this.status === 'cancelled';
  }

  private finalize(status: 'completed' | 'cancelled', reason: CompletionReason): SessionSnapshot {
    const elapsedMs = this.timer.stop(this.timeLimitMs);
    if (status === 'completed' && reason === 'time-limit') {
      const completedSeconds = Math.min(Math.floor(elapsedMs / 1000), MAX_CONSISTENCY_BUCKETS);
      while (this.secondBuckets.length < completedSeconds) {
        this.secondBuckets.push(0);
      }
    }
    this.status = status;
    this.completionReason = reason;
    const snapshot = this.buildSnapshot();
    this.frozenSnapshot = snapshot;
    return snapshot;
  }

  private rejected(reason: InputResult['reason']): InputResult {
    return {
      accepted: false,
      reason,
      snapshot: this.getSnapshot(),
    };
  }

  private buildSnapshot(): SessionSnapshot {
    const activeElapsedMs = this.timer.getActiveElapsedMs(this.timeLimitMs);
    const counters: ScoringCounters = {
      correctChars: this.correctChars,
      incorrectChars: this.incorrectChars,
      extraChars: this.extraChars,
      uncorrectedErrors: this.incorrectChars + this.extraChars,
      correctedErrors: this.correctedErrors,
      assistedChars: this.assistedChars,
      totalManualInserted: this.totalManualInserted,
      correctManualAttempts: this.correctManualAttempts,
      incorrectManualAttempts: this.incorrectManualAttempts,
      totalManualAttempts: this.correctManualAttempts + this.incorrectManualAttempts,
      symbolAttempts: this.symbolAttempts,
      symbolCorrectAttempts: this.symbolCorrectAttempts,
    };

    const metrics = computeScoringMetrics(counters, activeElapsedMs, this.secondBuckets);
    const charStatsCopy: Record<string, { readonly attempts: number; readonly errors: number }> =
      {};
    for (const [char, stat] of this.charStats.entries()) {
      charStatsCopy[char] = Object.freeze({ attempts: stat.attempts, errors: stat.errors });
    }

    const caret = this.freeZen
      ? Object.freeze({ index: this.caretIndex, line: this.freeLine, column: this.freeCol })
      : Object.freeze(getCaretPosition(this.target, this.caretIndex));

    const remainingMs =
      this.timeLimitMs !== null ? Math.max(0, this.timeLimitMs - activeElapsedMs) : null;

    const progress = this.freeZen ? 0 : Math.min(1, this.caretIndex / this.target.graphemes.length);

    return Object.freeze({
      sessionId: this.sessionId,
      status: this.status,
      completionReason: this.completionReason,
      targetLength: this.freeZen ? this.freeBuffer.length : this.target.graphemes.length,
      lineCount: this.freeZen ? this.freeLine + 1 : this.target.lineStarts.length,
      caret,
      progress,
      remainingMs,
      wasPaused: this.timer.wasPaused,
      pauseReason: this.pauseReason,
      wasAutoPaused: this.wasAutoPaused,
      wasManuallyPaused: this.wasManuallyPaused,
      pausedDurationMs: this.timer.pausedDurationMs,
      config: this.config,
      personalBestKey: this.personalBestKey,
      personalBestEligible: isPersonalBestEligible(this.config, {
        status: this.status,
        isTooShort: metrics.isTooShort,
        wasPaused: this.timer.wasPaused,
      }),
      metrics,
      charStats: Object.freeze(charStatsCopy),
    });
  }
}
