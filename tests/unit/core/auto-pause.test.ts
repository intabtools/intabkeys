import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CODE_BEHAVIOR,
  DEFAULT_TEXT_BEHAVIOR,
  TypingSessionEngine,
  getAutoPauseThresholdMs,
  validatePracticeConfig,
  type CodePracticeConfig,
  type MonotonicClock,
  type TextPracticeConfig,
} from '../../../src/core/index.ts';

function createFakeClock(start = 0): MonotonicClock & { advance(ms: number): void } {
  let now = start;
  return {
    now: () => now,
    advance(ms: number) {
      now += ms;
    },
  };
}

const completionText: TextPracticeConfig = {
  mode: 'text',
  language: 'en',
  category: 'sentences',
  format: 'completion',
  difficulty: 'normal',
  includeNumbers: false,
  includePunctuation: false,
  includeSymbols: false,
  behavior: { ...DEFAULT_TEXT_BEHAVIOR, autoPauseEnabled: true, autoPauseSeconds: 10 },
};

const timedText: TextPracticeConfig = {
  ...completionText,
  format: 'time',
  durationSeconds: 30,
};

const examText: TextPracticeConfig = {
  ...completionText,
  format: 'exam',
  durationSeconds: 60,
};

const codeCompletion: CodePracticeConfig = {
  mode: 'code',
  language: 'python',
  category: 'exercises',
  format: 'completion',
  difficulty: 'beginner',
  behavior: { ...DEFAULT_CODE_BEHAVIOR, autoPauseEnabled: true, autoPauseSeconds: 10 },
};

describe('automatic inactivity pause and resume', () => {
  it('enables default 10s auto-pause on eligible formats and disables on time/exam', () => {
    expect(getAutoPauseThresholdMs(completionText)).toBe(10_000);
    expect(getAutoPauseThresholdMs({ ...completionText, format: 'words', wordCount: 25 })).toBe(
      10_000
    );
    expect(getAutoPauseThresholdMs({ ...completionText, format: 'zen' })).toBe(10_000);
    expect(getAutoPauseThresholdMs(codeCompletion)).toBe(10_000);
    expect(
      getAutoPauseThresholdMs({ ...codeCompletion, format: 'exercises', exerciseCount: 3 })
    ).toBe(10_000);
    expect(getAutoPauseThresholdMs({ ...codeCompletion, format: 'lines', lineCount: 20 })).toBe(
      10_000
    );

    expect(getAutoPauseThresholdMs(timedText)).toBeNull();
    expect(getAutoPauseThresholdMs(examText)).toBeNull();
    expect(
      getAutoPauseThresholdMs({
        ...completionText,
        behavior: { ...DEFAULT_TEXT_BEHAVIOR, autoPauseEnabled: false },
      })
    ).toBeNull();
  });

  it('validates supported thresholds and rejects invalid ones', () => {
    for (const threshold of [5, 10, 15, 30, 60] as const) {
      expect(
        validatePracticeConfig({
          ...completionText,
          behavior: {
            ...DEFAULT_TEXT_BEHAVIOR,
            autoPauseEnabled: true,
            autoPauseSeconds: threshold,
          },
        }).ok
      ).toBe(true);
    }
    expect(
      validatePracticeConfig({
        ...completionText,
        behavior: {
          ...DEFAULT_TEXT_BEHAVIOR,
          autoPauseSeconds: 12 as 10,
        },
      }).ok
    ).toBe(false);
  });

  it('auto-pauses at exact threshold, excludes post-threshold idle, and preserves first resumed char', () => {
    const clock = createFakeClock();
    const engine = new TypingSessionEngine({
      config: {
        ...completionText,
        behavior: { ...DEFAULT_TEXT_BEHAVIOR, autoPauseEnabled: true, autoPauseSeconds: 10 },
      },
      targetText: 'abcd',
      clock,
    });

    engine.processText('a');
    expect(engine.currentStatus).toBe('active');

    // Waiting 9.9s stays active; tick does not reset inactivity timer
    clock.advance(9900);
    expect(engine.tick().status).toBe('active');

    // Delayed callback at 35s after last input: first 10s count, extra 25s excluded
    clock.advance(25_100);
    const paused = engine.tick();
    expect(paused.status).toBe('paused');
    expect(paused.pauseReason).toBe('inactivity');
    expect(paused.wasAutoPaused).toBe(true);
    expect(paused.wasManuallyPaused).toBe(false);
    expect(paused.metrics.activeElapsedMs).toBe(10_000);
    expect(paused.pausedDurationMs).toBe(25_000);

    // Resuming by typing 'b' must preserve 'b' exactly once
    const resumed = engine.processText('b');
    expect(resumed.accepted).toBe(true);
    expect(resumed.snapshot.status).toBe('active');
    expect(resumed.snapshot.pauseReason).toBeNull();
    expect(resumed.snapshot.caret.index).toBe(2);
    expect(resumed.snapshot.metrics.counters.correctChars).toBe(2);

    // Second auto-pause accumulates cleanly
    clock.advance(20_000); // 10s pre-pause + 10s paused
    expect(engine.tick().status).toBe('paused');
    clock.advance(5_000); // +5s paused
    const finish = engine.processText('cd');
    expect(finish.snapshot.status).toBe('completed');
    expect(finish.snapshot.metrics.activeElapsedMs).toBe(20_000);
    expect(finish.snapshot.pausedDurationMs).toBe(40_000);
    expect(finish.snapshot.wasPaused).toBe(true);
    expect(finish.snapshot.wasAutoPaused).toBe(true);
    expect(finish.snapshot.personalBestEligible).toBe(false);
  });

  it('never auto-pauses timed or exam sessions and keeps manual pause explicit', () => {
    const clock = createFakeClock();
    const timedEngine = new TypingSessionEngine({
      config: timedText,
      targetText: 'hello world test',
      clock,
    });
    timedEngine.processText('h');
    clock.advance(15_000);
    expect(timedEngine.tick().status).toBe('active');
    expect(timedEngine.getSnapshot().wasAutoPaused).toBe(false);

    // Manual pause blocks typing until explicit resume()
    const manualClock = createFakeClock();
    const manualEngine = new TypingSessionEngine({
      config: completionText,
      targetText: 'abc',
      clock: manualClock,
    });
    manualEngine.processText('a');
    manualEngine.pause();
    expect(manualEngine.getSnapshot().pauseReason).toBe('manual');
    expect(manualEngine.getSnapshot().wasManuallyPaused).toBe(true);
    expect(manualEngine.processText('b').accepted).toBe(false);
    manualEngine.resume();
    expect(manualEngine.processText('bc').snapshot.status).toBe('completed');
  });

  it('resets auto-pause state on restart and ignores stale ticks after completion', () => {
    const clock = createFakeClock();
    const engine = new TypingSessionEngine({
      config: completionText,
      targetText: 'ab',
      clock,
    });
    engine.processText('a');
    clock.advance(12_000);
    expect(engine.tick().status).toBe('paused');

    const restarted = engine.restart();
    expect(restarted.status).toBe('idle');
    expect(restarted.pauseReason).toBeNull();
    expect(restarted.wasAutoPaused).toBe(false);
    expect(restarted.pausedDurationMs).toBe(0);

    engine.processText('ab');
    clock.advance(60_000);
    expect(engine.tick().status).toBe('completed');
  });
});
