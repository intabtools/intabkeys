import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CODE_BEHAVIOR,
  DEFAULT_TEXT_BEHAVIOR,
  TypingSessionEngine,
  type CodePracticeConfig,
  type MonotonicClock,
  type TextPracticeConfig,
} from '../../src/core/index.ts';

function fakeClock(start = 0) {
  let now = start;
  const clock: MonotonicClock = { now: () => now };
  return {
    clock,
    advance(ms: number) {
      now += ms;
    },
  };
}

function makeTextConfig(overrides: Partial<TextPracticeConfig> = {}): TextPracticeConfig {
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

function makeCodeConfig(overrides: Partial<CodePracticeConfig> = {}): CodePracticeConfig {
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

describe('independent measurement verification', () => {
  it('matches hand-computed metrics for perfect typing (30 chars in 15s)', () => {
    // Expected: minutes = 0.25, WPM = (30/5)/0.25 = 24, Raw = 24, CPM = 120, Acc = 100%
    const clock = fakeClock();
    const target = 'alpha bravo charlie delta echo'; // 30 chars
    expect(target.length).toBe(30);

    const engine = new TypingSessionEngine({
      config: makeTextConfig(),
      targetText: target,
      clock: clock.clock,
    });
    engine.processText(target.slice(0, 15));
    clock.advance(15_000);
    const snap = engine.processText(target.slice(15)).snapshot;

    expect(snap.metrics.wpm).toBeCloseTo(24, 10);
    expect(snap.metrics.rawWpm).toBeCloseTo(24, 10);
    expect(snap.metrics.cpm).toBeCloseTo(120, 10);
    expect(snap.metrics.accuracy).toBeCloseTo(100, 10);
    expect(snap.metrics.counters.correctChars).toBe(30);
    expect(snap.metrics.counters.incorrectChars).toBe(0);
    expect(snap.metrics.counters.correctedErrors).toBe(0);
    expect(snap.metrics.counters.extraChars).toBe(0);
  });

  it('matches hand-computed metrics for corrected mistakes (50 target + 4 corrected errors in 30s)', () => {
    // Expected: minutes = 0.5, correct = 50, inserted = 54, attempts = 54, correctAttempts = 50
    // WPM = (50/5)/0.5 = 20, Raw = (54/5)/0.5 = 21.6, CPM = 100, Acc = (50/54)*100
    const clock = fakeClock();
    const target = 'abcdefghij'.repeat(5); // 50 chars
    const engine = new TypingSessionEngine({
      config: makeTextConfig(),
      targetText: target,
      clock: clock.clock,
    });

    for (let i = 0; i < 4; i += 1) {
      engine.processText('z');
      engine.processBackspace();
    }
    clock.advance(30_000);
    const snap = engine.processText(target).snapshot;

    expect(snap.metrics.wpm).toBeCloseTo(20, 10);
    expect(snap.metrics.rawWpm).toBeCloseTo(21.6, 10);
    expect(snap.metrics.cpm).toBeCloseTo(100, 10);
    expect(snap.metrics.accuracy).toBeCloseTo((50 / 54) * 100, 10);
    expect(snap.metrics.counters.correctedErrors).toBe(4);
    expect(snap.metrics.counters.uncorrectedErrors).toBe(0);
  });

  it('matches hand-computed metrics for uncorrected errors (17/20 correct in 20s)', () => {
    // Expected: minutes = 1/3, correct = 17, inserted = 20, WPM = (17/5)/(1/3) = 10.2, Raw = 12, CPM = 51, Acc = 85%
    const clock = fakeClock();
    const target = '1234567890abcdefghij'; // 20 chars
    const typed = '1234567890abcdeXXZij'; // 3 wrong chars left uncorrected
    const engine = new TypingSessionEngine({
      config: makeTextConfig(),
      targetText: target,
      clock: clock.clock,
    });

    // Idle time before first accepted input must not count toward elapsed time
    clock.advance(10_000);
    engine.processText(typed.slice(0, 10));
    clock.advance(20_000);
    const snap = engine.processText(typed.slice(10)).snapshot;

    expect(snap.metrics.wpm).toBeCloseTo(10.2, 10);
    expect(snap.metrics.rawWpm).toBeCloseTo(12, 10);
    expect(snap.metrics.cpm).toBeCloseTo(51, 10);
    expect(snap.metrics.accuracy).toBeCloseTo(85, 10);
    expect(snap.metrics.counters.incorrectChars).toBe(3);
    expect(snap.metrics.counters.uncorrectedErrors).toBe(3);
  });

  it('matches hand-computed metrics for extra chars and repeated backspace recovery', () => {
    // Target: "hi ok" (5 chars). Type "hixy ok" in 10s -> 5 correct, 2 extras, 7 inserted, 7 attempts
    // Expected: WPM = (5/5)/(10/60) = 6, Raw = (7/5)/(10/60) = 8.4, Acc = (5/7)*100
    const clock = fakeClock();
    const engine = new TypingSessionEngine({
      config: makeTextConfig(),
      targetText: 'hi ok',
      clock: clock.clock,
    });

    engine.processText('hixy ');
    clock.advance(10_000);
    const snap = engine.processText('ok').snapshot;

    expect(snap.metrics.wpm).toBeCloseTo(6, 10);
    expect(snap.metrics.rawWpm).toBeCloseTo(8.4, 10);
    expect(snap.metrics.accuracy).toBeCloseTo((5 / 7) * 100, 10);
    expect(snap.metrics.counters.extraChars).toBe(2);
    expect(snap.metrics.counters.uncorrectedErrors).toBe(2);

    // Repeated backspace on fresh session never underflows caret or counters
    const clean = new TypingSessionEngine({
      config: makeTextConfig(),
      targetText: 'ab',
      clock: fakeClock().clock,
    });
    clean.processText('a');
    expect(clean.processBackspace().accepted).toBe(true);
    expect(clean.processBackspace().accepted).toBe(false);
    expect(clean.processBackspace().reason).toBe('at-start');
    expect(clean.getSnapshot().caret.index).toBe(0);
    expect(clean.getSnapshot().metrics.counters.correctChars).toBe(0);
  });

  it('enforces exact deadline clamping with delayed background callback and excludes assisted chars', () => {
    // 15s timed test; type 25 chars steadily, callback arrives late at 18.5s
    // Expected: elapsed = 15_000ms (clamped), WPM = (25/5)/0.25 = 20
    const clock = fakeClock();
    const engine = new TypingSessionEngine({
      config: makeTextConfig({ format: 'time', durationSeconds: 15 }),
      targetText: 'a'.repeat(100),
      clock: clock.clock,
    });

    engine.processText('a'.repeat(25));
    clock.advance(18_500);
    const lateSnap = engine.tick();
    expect(lateSnap.status).toBe('completed');
    expect(lateSnap.metrics.activeElapsedMs).toBe(15_000);
    expect(lateSnap.metrics.wpm).toBeCloseTo(20, 10);

    // Code auto-indent + Tab expansion: 4-space indent via Tab = 1 manual space + 3 assisted spaces
    const cClock = fakeClock();
    const codeEngine = new TypingSessionEngine({
      config: makeCodeConfig({
        behavior: { ...DEFAULT_CODE_BEHAVIOR, tabBehavior: 'spaces-4', autoIndent: true },
      }),
      targetText: '    return 1;',
      clock: cClock.clock,
    });
    codeEngine.processTab(); // 1 manual + 3 assisted
    cClock.advance(60_000);
    const codeSnap = codeEngine.processText('return 1;').snapshot; // 9 manual chars -> total 10 manual
    expect(codeSnap.metrics.counters.correctChars).toBe(10);
    expect(codeSnap.metrics.counters.assistedChars).toBe(3);
    expect(codeSnap.metrics.wpm).toBeCloseTo(2, 10); // 10/5/1min = 2 (NOT 13/5 = 2.6!)
    expect(codeSnap.metrics.rawWpm).toBeCloseTo(2, 10);
  });

  it('handles 20,000-character custom passage across 40, 80, 120, and 200 WPM bursts cleanly', () => {
    const unit = 'steady typing builds lasting speed and accuracy '; // 48 chars
    const target = unit.repeat(417).slice(0, 20_000);
    expect(target.length).toBe(20_000);

    for (const wpm of [40, 80, 120, 200] as const) {
      const msPerChar = 60_000 / (wpm * 5);
      const clock = fakeClock();
      const engine = new TypingSessionEngine({
        config: makeTextConfig({ category: 'custom', format: 'completion' }),
        targetText: target,
        clock: clock.clock,
      });

      const sampleCount = 500;
      const startWall = performance.now();
      for (let i = 0; i < sampleCount; i += 1) {
        engine.processText(target[i] as string);
        engine.getCells(Math.max(0, i - 1), Math.min(target.length, i + 2));
        if (i < sampleCount - 1) clock.advance(msPerChar);
      }
      const wallMs = performance.now() - startWall;
      const snap = engine.getSnapshot();

      expect(snap.metrics.counters.correctChars).toBe(sampleCount);
      expect(snap.metrics.accuracy).toBe(100);
      expect(Number.isFinite(snap.metrics.wpm)).toBe(true);
      expect(wallMs).toBeLessThan(250);
    }
  });
});
