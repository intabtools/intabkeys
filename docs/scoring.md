# Scoring definitions

All formulas below are implemented in `src/core/scoring/metrics.ts` and shared identically across Text and Code modes. Full floating-point precision is retained internally; round only for display.

## Denominators and time

- **Active elapsed time (`activeElapsedMs`):** Monotonic elapsed time between the first accepted input and completion/cancellation, excluding explicitly paused intervals (when pausing is permitted by the test format).
- For timed formats (`time`, `exam`), `activeElapsedMs` is clamped to `durationSeconds × 1000` so delayed timer callbacks cannot deflate speeds.
- `activeMinutes = activeElapsedMs / 60_000`.
- **Zero-denominator safety:** When `activeElapsedMs === 0` or no manual attempts have occurred, all speed and accuracy percentages return finite `0` (never `NaN` or `Infinity`). Metrics that require samples (`symbolAccuracy`, `consistency`) return `null` when insufficient samples exist.
- **Short sessions:** Sessions with `activeElapsedMs < 1000` or `totalManualAttempts === 0` set `isTooShort: true`. Scores are still returned safely, and the session is marked ineligible for personal bests.

## Mutually exclusive counters

Manual counters strictly exclude Backspace, navigation keys, modifier keys, incomplete IME composition, and automatically inserted assistance (`isAssisted`).

| Counter                   | Definition                                                                                                                                                                  |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `correctChars`            | Currently `'correct'` target graphemes entered manually                                                                                                                     |
| `incorrectChars`          | Currently `'incorrect'` target graphemes entered manually                                                                                                                   |
| `extraChars`              | Currently present extra graphemes typed past a word (`' '`) or line (`'\n'`) boundary                                                                                       |
| `uncorrectedErrors`       | `incorrectChars + extraChars` (strictly disjoint)                                                                                                                           |
| `correctedErrors`         | Count of incorrect target graphemes or extra graphemes removed via Backspace                                                                                                |
| `assistedChars`           | Currently `'correct'` target graphemes inserted via auto-indent or multi-space Tab expansion                                                                                |
| `totalManualInserted`     | Total manual graphemes inserted into the buffer during the session (including later-deleted chars and extras; excluding `isAssisted` and rejected `stop-on-error` attempts) |
| `correctManualAttempts`   | Manual character-entry attempts matching the expected target grapheme                                                                                                       |
| `incorrectManualAttempts` | Manual character-entry attempts mismatching the expected target grapheme (including extras and rejected `stop-on-error` attempts)                                           |
| `totalManualAttempts`     | `correctManualAttempts + incorrectManualAttempts`                                                                                                                           |

## Formulas

- **WPM (net):** `(correctChars / 5) / activeMinutes`
  - Uncorrected errors are **not** subtracted a second time because `correctChars` already counts only currently matching manual characters.
- **Raw WPM:** `(totalManualInserted / 5) / activeMinutes`
- **CPM:** `correctChars / activeMinutes`
- **Accuracy (%):** `(correctManualAttempts / totalManualAttempts) × 100`
  - Corrected mistakes remain in `incorrectManualAttempts`, so backspacing does not erase them from accuracy.
- **Symbol accuracy (%):** `(symbolCorrectAttempts / symbolAttempts) × 100`, or `null` if `symbolAttempts === 0`.
  - Symbols are non-empty graphemes containing no letter, number, or whitespace (`!/[\p{L}\p{N}\s]/u`), such as punctuation, operators, brackets, and delimiters. Letters (including precomposed or combining accented letters), digits, and whitespace are excluded.
- **Consistency (%):** `clamp(0, 100, 100 × (1 − σ / μ))` computed over per-second manual insertion counts (converted to raw WPM equivalents). Returns `null` when fewer than 2 samples are recorded or `μ === 0`.
  - Paused intervals are excluded from active elapsed time, so pause gaps do not insert zero buckets. Mid-session inactive seconds and trailing full inactive seconds on timed-session expiry (`reason: 'time-limit'`) contribute `0` buckets.
  - Long sessions cap bucket storage at 3600 one-second buckets (`1 hour`) to bound memory; excess elapsed seconds stop appending raw buckets while maintaining session accuracy and speed counters.
- **Weak-character statistics:** Per-expected-grapheme `{ attempts, errors, errorRate }`, sorted by `errorRate` descending then `errors` descending (filtered by minimum attempt threshold when queried).

## Assisted input and Tab expansion

- **Auto-indent (`insertAssisted`):** Every automatically inserted indent grapheme sets `isAssisted: true`, increments `assistedChars`, and does **not** increment manual WPM, Raw WPM, CPM, or Accuracy counters.
- **Tab expansion:**
  - When the target grapheme is a literal `'\t'`, pressing `Tab` counts as 1 manual attempt (`'\t'`).
  - When `tabBehavior` is `'spaces-2'` or `'spaces-4'` and the target begins with spaces, pressing `Tab` records **1** manual space attempt for the single key press and marks the remaining expanded matching spaces as `isAssisted: true`.
  - Tab expansion never counts 1 key press as multiple manual characters.

## Rounding

Store full floating-point values in snapshots and storage. Use `roundForDisplay(value, decimals)` strictly in UI views (default convention: integer WPM/CPM, 1 decimal place for accuracy and consistency).

## Personal-best compatibility

Two results are comparable only when their canonical `getPersonalBestKey(config)` matches identically across:

- `mode`, `language`, `category`, `format`, target (`durationSeconds` / `wordCount` / `exerciseCount` / `lineCount`), `difficulty`
- Text modifiers (`includeNumbers`, `includePunctuation`, `includeSymbols`, `includeCapitalization`)
- Behavior rules (`errorBehavior`, `backspaceMode`, `tabBehavior`, `autoIndent`)

Sessions are ineligible for personal bests (`isPersonalBestEligible`) when:

- `isTooShort === true`
- `wasPaused === true`
- `format === 'zen'`
- `category === 'custom'`
- `status !== 'completed'`
