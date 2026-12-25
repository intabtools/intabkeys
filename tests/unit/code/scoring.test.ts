import { describe, expect, it } from 'vitest';
import { TypingSessionEngine, type MonotonicClock } from '../../../src/core/index.ts';
import { DEFAULT_CODE_CONFIG } from '../../../src/features/code-practice/config.ts';

function createFakeClock(start = 0): MonotonicClock & { advance(ms: number): void } {
  let now = start;
  return {
    now: () => now,
    advance(ms: number) {
      now += ms;
    },
  };
}

describe('code practice typing and scoring verification', () => {
  it('counts 4-space Tab expansion as 1 manual space plus 3 assisted spaces', () => {
    const clock = createFakeClock();
    const engine = new TypingSessionEngine({
      config: {
        ...DEFAULT_CODE_CONFIG,
        language: 'python',
        format: 'completion',
        behavior: {
          errorBehavior: 'continue',
          backspaceMode: 'allowed',
          tabBehavior: 'spaces-4',
          autoIndent: false,
        },
      },
      targetText: 'if x:\n    y = 1',
      clock,
    });

    engine.processText('if x:\n');
    clock.advance(6000); // 0.1 min
    engine.processTab(); // 4 spaces: 1 manual + 3 assisted
    engine.processText('y = 1');

    const snap = engine.getSnapshot();
    expect(snap.status).toBe('completed');
    // 15 chars total: 3 assisted spaces, 12 manual chars
    expect(snap.metrics.counters.assistedChars).toBe(3);
    expect(snap.metrics.counters.correctChars).toBe(12);
    expect(snap.metrics.counters.totalManualAttempts).toBe(12);
    // WPM = (12 / 5) / 0.1 = 24.0
    expect(snap.metrics.wpm).toBeCloseTo(24, 5);
    expect(snap.metrics.cpm).toBeCloseTo(120, 5);
    expect(snap.metrics.accuracy).toBe(100);
  });

  it('tracks Go literal tabs and symbol accuracy accurately', () => {
    const clock = createFakeClock();
    const engine = new TypingSessionEngine({
      config: {
        ...DEFAULT_CODE_CONFIG,
        language: 'go',
        format: 'completion',
        behavior: {
          errorBehavior: 'continue',
          backspaceMode: 'allowed',
          tabBehavior: 'literal',
          autoIndent: false,
        },
      },
      targetText: 'if ok {\n\ta := 1\n}',
      clock,
    });

    engine.processText('if ok {\n');
    clock.advance(10_000);
    engine.processTab();
    // Mistype ':' as ';', backspace, retype ':'
    engine.processText('a ;');
    engine.processBackspace();
    engine.processText(':= 1\n}');

    const snap = engine.getSnapshot();
    expect(snap.status).toBe('completed');
    // Total target = 17 chars, 1 corrected mistake -> 17/18 manual accuracy
    expect(snap.metrics.counters.correctChars).toBe(17);
    expect(snap.metrics.counters.correctedErrors).toBe(1);
    expect(snap.metrics.counters.assistedChars).toBe(0);
    expect(snap.metrics.accuracy).toBeCloseTo((17 / 18) * 100, 4);
    // Symbols in target: '{', ':', '=', '}' = 4 symbol chars + 1 wrong ';' attempt -> 4/5 = 80%
    expect(snap.metrics.symbolAccuracy).toBeCloseTo(80, 4);
  });
});
