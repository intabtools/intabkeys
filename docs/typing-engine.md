# Core typing engine

The typing engine lives under `src/core/` and is completely independent of Svelte, browser DOM globals, `localStorage`, `IndexedDB`, and UI components.

## Module layout

- `src/core/validation/config.ts`: Discriminated `PracticeConfig` types (`text` / `code`), `TypingBehaviorConfig`, validation (`validatePracticeConfig`), `getPersonalBestKey`, and `isPersonalBestEligible`.
- `src/core/timing/clock.ts`: Injectable `MonotonicClock` interface and pause/elapsed helpers.
- `src/core/typing/text.ts`: LF/CRLF normalization, grapheme segmentation (`Intl.Segmenter` with code-point fallback), symbol classification, and precomputed line-start lookup.
- `src/core/typing/types.ts`: Shared character-cell, extra-character, input-event, and result types.
- `src/core/scoring/metrics.ts`: Pure scoring formulas, consistency calculation, weak-character extraction, and `roundForDisplay`.
- `src/core/session/engine.ts`: `TypingSessionEngine` state machine with incremental O(1) counters, duplicate-completion guard, and immutable snapshot output.

## Lifecycle

```text
idle ──(first accepted input)──▶ active ──(complete / timer / target)──▶ completed
                                   │ ▲
                    pause (allowed)│ │resume
                                   ▼ │
                                 paused
  idle / active / paused ──(cancel)──▶ cancelled
  any state ──(restart)──▶ idle (new sessionId)
```

- **Start trigger:** Transitions from `idle` to `active` only on the first accepted character input (never on focus, modifiers, navigation, Backspace, or incomplete IME composition).
- **Pause policy:**
  - `time` and `exam` formats set `allowPause = false` so timed and exam-style tests cannot be silently paused (manually or automatically) into misleading results.
  - `words`, `exercises`, `lines`, `completion`, and `zen` formats allow explicit `pause()` / `resume()` and default to automatic inactivity pause after `10s` (`autoPauseSeconds` supports `5 | 10 | 15 | 30 | 60`, configurable via `autoPauseEnabled`).
  - Automatic pause freezes the timer at the exact threshold boundary (`lastInputAtMs + autoPauseMs`) so the pre-pause wait counts normally while subsequent idle/background time is excluded. Typing resumes automatically without dropping or duplicating the first resumed character.
  - Snapshots distinguish `pauseReason` (`'manual' | 'inactivity' | null`), `wasAutoPaused`, and `wasManuallyPaused`, and keep `personalBestEligible: false` whenever `wasPaused` is `true`.
- **Duplicate completion prevention:** Once `status` becomes `'completed'` or `'cancelled'`, subsequent input, `tick()`, `complete()`, and `cancel()` calls become no-ops and return the terminal snapshot.
- **Restart:** Resets all buffers, counters, extras, timing, and status to `'idle'` with a strictly incrementing `sessionId`.

## Input contract (for Phase 3/4 browser adapters)

Browser layers translate keyboard, `beforeinput`/`input`, and composition events into typed engine calls:

- `processText(rawText: string)`: Normalizes `\r\n`/`\r` to `\n`, segments into user-perceived graphemes, compares canonically equivalent NFC/NFD graphemes while preserving original target text and caret positions, and feeds each grapheme sequentially. Handles committed IME strings atomically without penalizing intermediate composition states.
- `processTab()`: Handles `Tab` according to `tabBehavior` (`'literal'`, `'spaces-2'`, `'spaces-4'`, or `'ignore'`).
- `processBackspace()`: Respects `backspaceMode` (`'allowed'`, `'current-word'`, `'disabled'`). Deletes extra characters attached before the caret before moving back into target characters.
- `insertAssisted(rawText: string)`: Inserts matching target graphemes marked `isAssisted: true` (for auto-indent) without inflating manual speed or accuracy counters.
- `tick()`: Advances timer checks for `time` / `exam` formats and completes cleanly at the exact duration boundary.

Browser adapters are responsible for ignoring modifier/navigation keys, buffering active IME compositions (`compositionstart` / `compositionupdate`), handling focus loss, and preventing unwanted paste during standard tests.

## Alignment and extra characters

- Normal mismatches mark the target grapheme cell as `'incorrect'`.
- In `continue-on-error` mode, typing a non-whitespace character at a `' '` boundary or a non-newline character at a `'\n'` boundary attaches it to `extras` at that boundary slot (capped at 20 per slot) so subsequent words and code lines remain aligned.
- In `stop-on-error` mode, mismatched attempts do not advance the caret or attach extras, but still increment `incorrectManualAttempts` so accuracy remains honest.
- Line starts are precomputed once on session initialization so `caret` (`index`, `line`, `column`) resolves without scanning the full text per keystroke.

## Immutability and responsiveness

- All counters update incrementally in O(1) per grapheme; `getSnapshot()` returns cloned, frozen snapshots so external mutations cannot corrupt engine state.
- Animation, smooth caret interpolation, and scrolling remain presentation concerns in Svelte components and never alter engine state, timing, or scoring.
