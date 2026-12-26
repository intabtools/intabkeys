import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CODE_BEHAVIOR,
  DEFAULT_TEXT_BEHAVIOR,
  MAX_EXTRAS_PER_SLOT,
  TypingSessionEngine,
  type CodePracticeConfig,
  type MonotonicClock,
  type TextPracticeConfig,
} from '../../../src/core/index.ts';

function createFakeClock(start = 1000) {
  let now = start;
  const clock: MonotonicClock = { now: () => now };
  return {
    clock,
    advance(ms: number) {
      now += ms;
    },
    set(ms: number) {
      now = ms;
    },
  };
}

function textConfig(overrides: Partial<TextPracticeConfig> = {}): TextPracticeConfig {
  return {
    mode: 'text',
    language: 'en',
    category: 'words',
    format: 'completion',
    difficulty: 'normal',
    includeNumbers: false,
    includePunctuation: false,
    includeSymbols: false,
    behavior: { ...DEFAULT_TEXT_BEHAVIOR },
    ...overrides,
  };
}

function codeConfig(overrides: Partial<CodePracticeConfig> = {}): CodePracticeConfig {
  return {
    mode: 'code',
    language: 'typescript',
    category: 'snippets',
    format: 'completion',
    difficulty: 'beginner',
    behavior: { ...DEFAULT_CODE_BEHAVIOR },
    ...overrides,
  };
}

describe('TypingSessionEngine lifecycle and timing', () => {
  it('stays idle until first accepted input and prevents duplicate completion', () => {
    const fake = createFakeClock(500);
    const engine = new TypingSessionEngine({
      config: textConfig(),
      targetText: 'hi',
      clock: fake.clock,
    });

    expect(engine.currentStatus).toBe('idle');
    expect(engine.processBackspace().accepted).toBe(false);
    expect(engine.processText('').accepted).toBe(false);
    expect(engine.currentStatus).toBe('idle');

    engine.processText('h');
    expect(engine.currentStatus).toBe('active');
    fake.advance(2000);
    const finished = engine.processText('i').snapshot;

    expect(finished.status).toBe('completed');
    expect(finished.completionReason).toBe('target-reached');
    expect(finished.metrics.activeElapsedMs).toBe(2000);
    expect(finished.personalBestEligible).toBe(true);

    // Subsequent inputs / complete / cancel / tick must not mutate terminal snapshot
    fake.advance(5000);
    const retry = engine.processText('!');
    expect(retry.accepted).toBe(false);
    expect(retry.reason).toBe('session-finished');
    expect(engine.complete()).toBe(finished);
    expect(engine.cancel()).toBe(finished);
    expect(engine.tick()).toBe(finished);
  });

  it('clamps timed and exam sessions at exact duration boundaries and forbids pausing', () => {
    for (const format of ['time', 'exam'] as const) {
      const fake = createFakeClock(0);
      const engine = new TypingSessionEngine({
        config: textConfig({ format, durationSeconds: 15 }),
        targetText: 'the quick brown fox jumps over the lazy dog',
        clock: fake.clock,
      });

      engine.processText('the ');
      expect(engine.pause()).toMatchObject({ accepted: false, reason: 'pause-not-allowed' });

      // Simulate delayed timer firing 800ms past 15s
      fake.advance(15_800);
      const late = engine.processText('q');
      expect(late.accepted).toBe(false);
      expect(late.reason).toBe('time-limit-reached');
      expect(late.snapshot.status).toBe('completed');
      expect(late.snapshot.completionReason).toBe('time-limit');
      expect(late.snapshot.metrics.activeElapsedMs).toBe(15_000);
      expect(late.snapshot.remainingMs).toBe(0);
    }
  });

  it('supports pause/resume for allowed formats and flags wasPaused', () => {
    const fake = createFakeClock(0);
    const engine = new TypingSessionEngine({
      config: textConfig({ format: 'words', wordCount: 5 }),
      targetText: 'one two',
      clock: fake.clock,
    });

    engine.processText('one');
    fake.advance(1000);
    expect(engine.pause().accepted).toBe(true);
    expect(engine.processText(' ').accepted).toBe(false);

    // Time spent paused must not inflate elapsed time
    fake.advance(30_000);
    expect(engine.resume().accepted).toBe(true);
    fake.advance(1000);
    const snap = engine.processText(' two').snapshot;

    expect(snap.status).toBe('completed');
    expect(snap.wasPaused).toBe(true);
    expect(snap.pausedDurationMs).toBe(30_000);
    expect(snap.metrics.activeElapsedMs).toBe(2000);
    expect(snap.personalBestEligible).toBe(false);
  });

  it('handles cancel, restart with incrementing sessionId, and frozen snapshots', () => {
    const fake = createFakeClock(0);
    const engine = new TypingSessionEngine({
      config: textConfig(),
      targetText: 'abc',
      clock: fake.clock,
    });

    const firstId = engine.currentSessionId;
    engine.processText('a');
    fake.advance(1500);
    const cancelled = engine.cancel();
    expect(cancelled.status).toBe('cancelled');
    expect(cancelled.personalBestEligible).toBe(false);
    expect(Object.isFrozen(cancelled)).toBe(true);
    expect(Object.isFrozen(cancelled.metrics)).toBe(true);

    const restarted = engine.restart();
    expect(restarted.sessionId).toBe(firstId + 1);
    expect(restarted.status).toBe('idle');
    expect(restarted.metrics.counters.totalManualAttempts).toBe(0);
  });
});

describe('TypingSessionEngine input correctness and scoring', () => {
  it('tracks corrected errors in accuracy while keeping WPM based on current correct chars', () => {
    const fake = createFakeClock(0);
    const engine = new TypingSessionEngine({
      config: textConfig(),
      targetText: 'hello',
      clock: fake.clock,
    });

    engine.processText('hx'); // 1 correct, 1 incorrect
    engine.processBackspace(); // removes 'x', correctedErrors = 1
    fake.advance(60_000);
    const snap = engine.processText('ello').snapshot;

    expect(snap.metrics.counters.correctChars).toBe(5);
    expect(snap.metrics.counters.incorrectChars).toBe(0);
    expect(snap.metrics.counters.correctedErrors).toBe(1);
    expect(snap.metrics.counters.totalManualAttempts).toBe(6);
    expect(snap.metrics.counters.correctManualAttempts).toBe(5);
    expect(snap.metrics.counters.totalManualInserted).toBe(6);
    expect(snap.metrics.wpm).toBeCloseTo(1, 10);
    expect(snap.metrics.rawWpm).toBeCloseTo(1.2, 10);
    expect(snap.metrics.accuracy).toBeCloseTo((5 / 6) * 100, 10);

    const cells = engine.getCells();
    expect(cells[1]?.wasCorrected).toBe(true);
    expect(cells[1]?.status).toBe('correct');
  });

  it('handles extra characters at word boundaries and respects backspace restrictions', () => {
    const fake = createFakeClock(0);
    const engine = new TypingSessionEngine({
      config: textConfig({
        behavior: { ...DEFAULT_TEXT_BEHAVIOR, backspaceMode: 'current-word' },
      }),
      targetText: 'hi ok',
      clock: fake.clock,
    });

    engine.processText('hixy'); // x, y are extras attached at slot 2 (' ')
    expect(engine.getSnapshot().metrics.counters.extraChars).toBe(2);
    expect(engine.getSnapshot().caret.index).toBe(2);

    // Deleting extras at current boundary works even in current-word mode
    expect(engine.processBackspace().accepted).toBe(true);
    expect(engine.getSnapshot().metrics.counters.extraChars).toBe(1);

    // Advance past space with 1 remaining extra
    engine.processText(' ');
    expect(engine.getSnapshot().caret.index).toBe(3);
    expect(engine.processBackspace()).toMatchObject({ accepted: false, reason: 'word-boundary' });

    const done = engine.processText('ok').snapshot;
    expect(done.status).toBe('completed');
    expect(done.metrics.counters.extraChars).toBe(1);
    expect(done.metrics.counters.uncorrectedErrors).toBe(1);
    expect(done.metrics.counters.correctedErrors).toBe(1);
  });

  it('caps extra characters per boundary slot without corrupting counters or recovery', () => {
    const fake = createFakeClock(0);
    const engine = new TypingSessionEngine({
      config: textConfig(),
      targetText: 'a b',
      clock: fake.clock,
    });

    engine.processText('a');
    const overflow = engine.processText('z'.repeat(MAX_EXTRAS_PER_SLOT + 5));
    expect(overflow.processedCount).toBe(MAX_EXTRAS_PER_SLOT);
    expect(overflow.reason).toBe('extra-limit');
    expect(engine.getSnapshot().metrics.counters.extraChars).toBe(MAX_EXTRAS_PER_SLOT);
    expect(engine.getSnapshot().metrics.counters.totalManualInserted).toBe(1 + MAX_EXTRAS_PER_SLOT);
    expect(engine.getSnapshot().metrics.counters.incorrectManualAttempts).toBe(MAX_EXTRAS_PER_SLOT);

    // Backspace recovery and advancing past the space boundary remain exact
    expect(engine.processBackspace().accepted).toBe(true);
    expect(engine.getSnapshot().metrics.counters.extraChars).toBe(MAX_EXTRAS_PER_SLOT - 1);
    expect(engine.getSnapshot().metrics.counters.correctedErrors).toBe(1);
    expect(engine.processText(' b').snapshot.status).toBe('completed');
    expect(engine.getSnapshot().metrics.counters.extraChars).toBe(MAX_EXTRAS_PER_SLOT - 1);
  });

  it('enforces stop-on-error and disabled backspace modes', () => {
    const fake = createFakeClock(0);
    const engine = new TypingSessionEngine({
      config: textConfig({
        behavior: {
          ...DEFAULT_TEXT_BEHAVIOR,
          errorBehavior: 'stop',
          backspaceMode: 'disabled',
        },
      }),
      targetText: 'cat',
      clock: fake.clock,
    });

    const bad = engine.processText('x');
    expect(bad.accepted).toBe(false);
    expect(bad.reason).toBe('stop-on-error');
    expect(bad.snapshot.caret.index).toBe(0);
    expect(bad.snapshot.metrics.counters.incorrectManualAttempts).toBe(1);
    expect(bad.snapshot.metrics.counters.totalManualInserted).toBe(0);

    expect(engine.processBackspace()).toMatchObject({
      accepted: false,
      reason: 'backspace-disabled',
    });

    const done = engine.processText('cat').snapshot;
    expect(done.status).toBe('completed');
    expect(done.metrics.counters.totalManualAttempts).toBe(4);
    expect(done.metrics.accuracy).toBeCloseTo(75, 10);
  });

  it('matches canonically equivalent NFC and NFD graphemes while preserving original target text', () => {
    const fake = createFakeClock(0);
    const precomposed = 'caf\u00e9!';
    const decomposed = 'cafe\u0301!';
    const engine = new TypingSessionEngine({
      config: textConfig(),
      targetText: precomposed,
      clock: fake.clock,
    });

    const snap = engine.processText(decomposed).snapshot;
    expect(snap.status).toBe('completed');
    expect(snap.targetLength).toBe(5);
    expect(snap.metrics.counters.correctChars).toBe(5);
    expect(snap.metrics.counters.symbolAttempts).toBe(1);
    expect(snap.metrics.symbolAccuracy).toBe(100);
    // Original target text remains untouched
    expect(engine.getCells()[3]?.expected).toBe('\u00e9');
    expect(engine.getCells()[4]?.index).toBe(4);
  });

  it('finalizes timed sessions as time-limit even if assist, complete, or cancel arrives late', () => {
    for (const action of ['assist', 'complete', 'cancel'] as const) {
      const fake = createFakeClock(0);
      const engine = new TypingSessionEngine({
        config: codeConfig({ format: 'time', durationSeconds: 10 }),
        targetText: '  hello world',
        clock: fake.clock,
      });
      engine.processText(' ');
      fake.advance(10_500);

      if (action === 'assist') {
        const res = engine.insertAssisted(' ');
        expect(res.accepted).toBe(false);
        expect(res.reason).toBe('time-limit-reached');
      } else if (action === 'complete') {
        engine.complete();
      } else {
        engine.cancel();
      }

      const snap = engine.getSnapshot();
      expect(snap.status).toBe('completed');
      expect(snap.completionReason).toBe('time-limit');
      expect(snap.metrics.activeElapsedMs).toBe(10_000);
    }
  });

  it('accounts for trailing inactive seconds on timed expiry and caps buckets at 1 hour', () => {
    const fake = createFakeClock(0);
    const timed = new TypingSessionEngine({
      config: textConfig({ format: 'time', durationSeconds: 15 }),
      targetText: 'a'.repeat(50),
      clock: fake.clock,
    });

    timed.processText('aaaaa');
    fake.advance(1000);
    timed.processText('aaaaa');
    // Idle for the remaining 14 seconds until expiry
    fake.advance(14_000);
    const done = timed.tick();
    expect(done.status).toBe('completed');
    expect(done.metrics.consistency).not.toBeNull();
    expect(done.metrics.consistency as number).toBeLessThan(20);

    // One-hour cap: typing past 3600s does not throw or break counters
    const zenFake = createFakeClock(0);
    const zen = new TypingSessionEngine({
      config: textConfig({ format: 'zen' }),
      targetText: '',
      clock: zenFake.clock,
    });
    zen.processText('a');
    zenFake.advance(3_605_000);
    const afterHour = zen.processText('b').snapshot;
    expect(afterHour.metrics.counters.correctChars).toBe(2);
    expect(Number.isFinite(afterHour.metrics.wpm)).toBe(true);
  });

  it('handles multiline code, Tab expansion, and explicit assistance without inflating manual speed', () => {
    const fake = createFakeClock(0);
    const engine = new TypingSessionEngine({
      config: codeConfig({
        behavior: { ...DEFAULT_CODE_BEHAVIOR, tabBehavior: 'spaces-2', autoIndent: false },
      }),
      targetText: 'if (x) {\r\n  y();\r\n  z();\r\n}',
      clock: fake.clock,
    });

    engine.processText('if (x) {\n');
    // Explicit assistance inserts two leading spaces without counting as manual chars
    expect(engine.insertAssisted('  ').accepted).toBe(true);
    expect(engine.getSnapshot().metrics.counters.assistedChars).toBe(2);
    expect(engine.getSnapshot().metrics.counters.correctChars).toBe(9);

    engine.processText('y();\n');
    // Tab key expands 2 spaces: 1 manual attempt + 1 assisted char
    expect(engine.processTab().accepted).toBe(true);
    expect(engine.getSnapshot().metrics.counters.assistedChars).toBe(3);
    expect(engine.getSnapshot().metrics.counters.correctChars).toBe(15);

    fake.advance(10_000);
    const snap = engine.processText('z();\n}').snapshot;
    expect(snap.status).toBe('completed');
    expect(snap.lineCount).toBe(4);
    expect(snap.metrics.counters.assistedChars).toBe(3);
    expect(snap.metrics.counters.correctChars).toBe(snap.targetLength - 3);
  });

  it.each([true, false])(
    'handles nested indentation, dedentation and blank lines with autoIndent=%s',
    (autoIndent) => {
      const fake = createFakeClock();
      const engine = new TypingSessionEngine({
        config: codeConfig({ behavior: { ...DEFAULT_CODE_BEHAVIOR, autoIndent } }),
        targetText: 'a\r\n  b\n\t\tc\n\n d\ne',
        clock: fake.clock,
      });
      engine.processText('a\n');
      expect(engine.getSnapshot().caret.index).toBe(autoIndent ? 4 : 2);
      expect(engine.getCells()[2]?.isAssisted).toBe(autoIndent);
      engine.processText(autoIndent ? 'b\nc\n' : '  b\n\t\tc\n');
      expect(engine.getSnapshot().caret.index).toBe(10);
      fake.advance(6000);
      const snap = engine.processText(autoIndent ? '\nd\ne' : '\n d\ne').snapshot;
      expect(snap.status).toBe('completed');
      expect(snap.personalBestKey).toContain(autoIndent ? 'ai=1' : 'ai=0');
      expect(snap.metrics.counters.assistedChars).toBe(autoIndent ? 5 : 0);
      expect(snap.metrics.counters.totalManualAttempts).toBe(autoIndent ? 10 : 15);
      expect(snap.metrics.accuracy).toBe(100);
      expect(snap.metrics.wpm).toBeCloseTo(autoIndent ? 20 : 30);
      expect(snap.metrics.rawWpm).toBeCloseTo(snap.metrics.wpm);
      expect(snap.metrics.cpm).toBeCloseTo(snap.metrics.wpm * 5);
    }
  );

  it('rejects mismatched assisted input without mutating state', () => {
    const fake = createFakeClock(0);
    const engine = new TypingSessionEngine({
      config: codeConfig(),
      targetText: '  ok',
      clock: fake.clock,
    });

    const bad = engine.insertAssisted('    ');
    expect(bad.accepted).toBe(false);
    expect(bad.reason).toBe('assist-mismatch');
    expect(bad.snapshot.caret.index).toBe(0);
    expect(bad.snapshot.status).toBe('idle');
  });

  it('removes assisted Zen spaces before decrementing manual characters', () => {
    const engine = new TypingSessionEngine({
      config: codeConfig({
        format: 'zen',
        behavior: { ...DEFAULT_CODE_BEHAVIOR, tabBehavior: 'spaces-4' },
      }),
      targetText: '',
      clock: createFakeClock().clock,
    });
    engine.processTab();
    expect(engine.getCells().map((cell) => cell.isAssisted)).toEqual([false, true, true, true]);
    for (const assistedChars of [2, 1, 0]) {
      expect(engine.processBackspace().snapshot.metrics.counters).toMatchObject({
        correctChars: 1,
        assistedChars,
      });
    }
    expect(engine.processBackspace().snapshot.metrics.counters.correctChars).toBe(0);
    engine.restart();
    engine.processText('test');
    expect(engine.getCells().some((cell) => cell.isAssisted)).toBe(false);
  });

  it('keeps inactivity pause on empty input, disabled Backspace and ignored Tab', () => {
    const fake = createFakeClock();
    const engine = new TypingSessionEngine({
      config: textConfig({
        behavior: {
          ...DEFAULT_TEXT_BEHAVIOR,
          autoPauseEnabled: true,
          backspaceMode: 'disabled',
          tabBehavior: 'ignore',
        },
      }),
      targetText: 'ab',
      clock: fake.clock,
    });
    engine.processText('a');
    fake.advance(12000);
    expect(engine.tick().status).toBe('paused');
    expect(engine.processText('').snapshot.status).toBe('paused');
    expect(engine.processBackspace().snapshot.status).toBe('paused');
    expect(engine.processTab().snapshot.status).toBe('paused');
    expect(engine.processText('b').snapshot.status).toBe('completed');
  });

  it('keeps inactivity pause when current-word Backspace cannot cross a boundary', () => {
    const fake = createFakeClock();
    const engine = new TypingSessionEngine({
      config: textConfig({
        behavior: {
          ...DEFAULT_TEXT_BEHAVIOR,
          autoPauseEnabled: true,
          backspaceMode: 'current-word',
        },
      }),
      targetText: 'a b',
      clock: fake.clock,
    });
    engine.processText('a ');
    fake.advance(12000);
    expect(engine.processBackspace().snapshot.pauseReason).toBe('inactivity');
    expect(engine.processText('b').snapshot.status).toBe('completed');
  });

  it('supports open-ended Zen practice and manual completion', () => {
    const fake = createFakeClock(0);
    const engine = new TypingSessionEngine({
      config: textConfig({ format: 'zen' }),
      targetText: '',
      clock: fake.clock,
    });

    engine.processText('free ');
    fake.advance(2000);
    engine.processText('typing');
    const done = engine.complete();

    expect(done.status).toBe('completed');
    expect(done.completionReason).toBe('manual');
    expect(done.metrics.counters.correctChars).toBe(11);
    expect(done.personalBestEligible).toBe(false);
  });

  it('handles long sequences efficiently without memory leaks across restarts', () => {
    const fake = createFakeClock(0);
    const chunk = 'const value = 42;\n';
    const target = chunk.repeat(250); // 4,500 chars
    const engine = new TypingSessionEngine({
      config: codeConfig({ format: 'time', durationSeconds: 600 }),
      targetText: target,
      clock: fake.clock,
    });

    for (let i = 0; i < 250; i += 1) {
      engine.processText(chunk);
      fake.advance(100);
    }

    const done = engine.getSnapshot();
    expect(done.status).toBe('completed');
    expect(done.metrics.counters.correctChars).toBe(target.length);
    expect(engine.getCells(0, 10).length).toBe(10);

    const reset = engine.restart();
    expect(reset.caret.index).toBe(0);
    expect(reset.metrics.counters.correctChars).toBe(0);
  });
});
