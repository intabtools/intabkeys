import type { CodeExercise, CodeLanguageId } from '../types.ts';

/**
 * Deeper curated exercises (25 to 60 lines) providing sustained typing practice
 * across algorithms, data structures, parsers, utilities, and symbol-rich idioms.
 */
export const DEEP_EXERCISES_BY_LANG: Readonly<
  Partial<Record<CodeLanguageId, readonly CodeExercise[]>>
> = {
  c: [
    {
      id: 'c-adv-04',
      language: 'c',
      title: 'Bounded circular queue',
      difficulty: 'advanced',
      category: 'types',
      indentStyle: 'spaces-4',
      license: 'original',
      code: `#include <stdbool.h>
#include <stddef.h>

/* Fixed-capacity ring queue storing integers without heap allocation. */
typedef struct {
    int *items;
    size_t capacity;
    size_t head;
    size_t tail;
    size_t count;
} IntQueue;

void queue_init(IntQueue *q, int *buffer, size_t capacity) {
    q->items = buffer;
    q->capacity = capacity;
    q->head = 0;
    q->tail = 0;
    q->count = 0;
}

bool queue_push(IntQueue *q, int value) {
    if (q->count == q->capacity || q->capacity == 0) {
        return false;
    }
    q->items[q->tail] = value;
    q->tail = (q->tail + 1) % q->capacity;
    q->count += 1;
    return true;
}

bool queue_pop(IntQueue *q, int *out) {
    if (q->count == 0) {
        return false;
    }
    *out = q->items[q->head];
    q->head = (q->head + 1) % q->capacity;
    q->count -= 1;
    return true;
}

unsigned int queue_toggle_flag(unsigned int flags, unsigned int bit) {
    return (flags & bit) ? (flags & ~bit) : (flags ^ bit);
}`,
    },
  ],
  cpp: [
    {
      id: 'cpp-adv-04',
      language: 'cpp',
      title: 'Prefix sum query helper',
      difficulty: 'advanced',
      category: 'collections',
      indentStyle: 'spaces-4',
      license: 'original',
      code: `#include <cstddef>
#include <stdexcept>
#include <vector>

// Supports O(1) inclusive range sum queries after linear preprocessing.
class PrefixSums {
    std::vector<long long> prefix_;

public:
    explicit PrefixSums(const std::vector<int>& values) {
        prefix_.reserve(values.size() + 1);
        prefix_.push_back(0);
        for (int v : values) {
            prefix_.push_back(prefix_.back() + static_cast<long long>(v));
        }
    }

    long long range_sum(std::size_t left, std::size_t right) const {
        if (left > right || right + 1 >= prefix_.size()) {
            throw std::out_of_range("range indices out of bounds");
        }
        return prefix_[right + 1] - prefix_[left];
    }

    std::size_t size() const noexcept {
        return prefix_.empty() ? 0 : prefix_.size() - 1;
    }
};`,
    },
  ],
  python: [
    {
      id: 'py-adv-04',
      language: 'python',
      title: 'LRU cache module',
      difficulty: 'advanced',
      category: 'types',
      indentStyle: 'spaces-4',
      license: 'original',
      code: `from collections import OrderedDict
from typing import Generic, TypeVar

K = TypeVar("K")
V = TypeVar("V")


class LruCache(Generic[K, V]):
    """Bounded least-recently-used cache backed by OrderedDict."""

    def __init__(self, capacity: int) -> None:
        if capacity < 1:
            raise ValueError("capacity must be at least 1")
        self._capacity = capacity
        self._store: OrderedDict[K, V] = OrderedDict()

    def get(self, key: K, default: V | None = None) -> V | None:
        if key not in self._store:
            return default
        self._store.move_to_end(key)
        return self._store[key]

    def put(self, key: K, value: V) -> None:
        if key in self._store:
            self._store.move_to_end(key)
        self._store[key] = value
        if len(self._store) > self._capacity:
            self._store.popitem(last=False)

    def clear(self) -> None:
        self._store.clear()

    def __len__(self) -> int:
        return len(self._store)`,
    },
  ],
  javascript: [
    {
      id: 'js-adv-04',
      language: 'javascript',
      title: 'Sliding window rate limiter',
      difficulty: 'advanced',
      category: 'utility',
      indentStyle: 'spaces-2',
      license: 'original',
      code: `// Tracks timestamps inside a rolling window without external dependencies.
export class RateLimiter {
  #maxRequests;
  #windowMs;
  #events = new Map();

  constructor(maxRequests, windowMs) {
    if (maxRequests < 1 || windowMs <= 0) {
      throw new RangeError('Invalid rate limiter bounds');
    }
    this.#maxRequests = maxRequests;
    this.#windowMs = windowMs;
  }

  allow(key, nowMs = Date.now()) {
    const cutoff = nowMs - this.#windowMs;
    const prev = this.#events.get(key) ?? [];
    const active = prev.filter((ts) => ts > cutoff);

    if (active.length >= this.#maxRequests) {
      this.#events.set(key, active);
      return { allowed: false, remaining: 0 };
    }

    active.push(nowMs);
    this.#events.set(key, active);
    return {
      allowed: true,
      remaining: this.#maxRequests - active.length,
    };
  }

  reset(key) {
    if (key === undefined) {
      this.#events.clear();
      return;
    }
    this.#events.delete(key);
  }
}`,
    },
  ],
  typescript: [
    {
      id: 'ts-adv-04',
      language: 'typescript',
      title: 'Bounded event history buffer',
      difficulty: 'advanced',
      category: 'collections',
      indentStyle: 'spaces-2',
      license: 'original',
      code: `export interface TimedSample<T> {
  readonly atMs: number;
  readonly value: T;
}

/** Keeps the most recent N samples in insertion order with O(1) snapshot reads. */
export class RollingBuffer<T> {
  readonly #capacity: number;
  readonly #items: TimedSample<T>[] = [];

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError('capacity must be a positive integer');
    }
    this.#capacity = capacity;
  }

  push(value: T, atMs: number): void {
    this.#items.push({ atMs, value });
    if (this.#items.length > this.#capacity) {
      this.#items.shift();
    }
  }

  since(cutoffMs: number): readonly TimedSample<T>[] {
    return this.#items.filter((entry) => entry.atMs >= cutoffMs);
  }

  latest(): TimedSample<T> | null {
    return this.#items.length > 0 ? (this.#items[this.#items.length - 1] ?? null) : null;
  }

  clear(): void {
    this.#items.length = 0;
  }

  get size(): number {
    return this.#items.length;
  }
}`,
    },
  ],
  java: [
    {
      id: 'java-adv-04',
      language: 'java',
      title: 'Bounded token bucket',
      difficulty: 'advanced',
      category: 'utility',
      indentStyle: 'spaces-4',
      license: 'original',
      code: `public final class TokenBucket {
    private final double capacity;
    private final double refillPerSecond;
    private double tokens;
    private long lastNanos;

    public TokenBucket(double capacity, double refillPerSecond, long nowNanos) {
        if (capacity <= 0 || refillPerSecond <= 0) {
            throw new IllegalArgumentException("capacity and refill rate must be positive");
        }
        this.capacity = capacity;
        this.refillPerSecond = refillPerSecond;
        this.tokens = capacity;
        this.lastNanos = nowNanos;
    }

    public boolean tryConsume(double amount, long nowNanos) {
        refill(nowNanos);
        if (amount <= 0 || tokens < amount) {
            return false;
        }
        tokens -= amount;
        return true;
    }

    private void refill(long nowNanos) {
        if (nowNanos <= lastNanos) return;
        double elapsedSeconds = (nowNanos - lastNanos) / 1_000_000_000.0;
        tokens = Math.min(capacity, tokens + elapsedSeconds * refillPerSecond);
        lastNanos = nowNanos;
    }
}`,
    },
  ],
  csharp: [
    {
      id: 'cs-adv-04',
      language: 'csharp',
      title: 'Retry policy helper',
      difficulty: 'advanced',
      category: 'error-handling',
      indentStyle: 'spaces-4',
      license: 'original',
      code: `public static class RetryPolicy
{
    public static async Task<T> RunAsync<T>(
        Func<CancellationToken, Task<T>> action,
        int maxAttempts = 3,
        TimeSpan? baseDelay = null,
        CancellationToken ct = default)
    {
        if (maxAttempts < 1)
        {
            throw new ArgumentOutOfRangeException(nameof(maxAttempts));
        }

        var delay = baseDelay ?? TimeSpan.FromMilliseconds(50);
        Exception? lastError = null;

        for (int attempt = 1; attempt <= maxAttempts; attempt++)
        {
            ct.ThrowIfCancellationRequested();
            try
            {
                return await action(ct);
            }
            catch (Exception ex) when (attempt < maxAttempts && ex is not OperationCanceledException)
            {
                lastError = ex;
                await Task.Delay(delay * attempt, ct);
            }
        }

        throw lastError ?? new InvalidOperationException("Retry attempts exhausted");
    }
}`,
    },
  ],
  rust: [
    {
      id: 'rust-adv-04',
      language: 'rust',
      title: 'Key-value parser',
      difficulty: 'advanced',
      category: 'error-handling',
      indentStyle: 'spaces-4',
      license: 'original',
      code: `use std::collections::BTreeMap;

// Parses simple "key=value" lines while ignoring comments and blanks.
pub fn parse_env(input: &str) -> Result<BTreeMap<String, String>, String> {
    let mut map = BTreeMap::new();

    for (idx, raw_line) in input.lines().enumerate() {
        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        let Some((key, value)) = line.split_once('=') else {
            return Err(format!("line {}: expected key=value", idx + 1));
        };
        let key = key.trim();
        if key.is_empty() || key.contains(char::is_whitespace) {
            return Err(format!("line {}: invalid key '{key}'", idx + 1));
        }
        let cleaned = value.trim().trim_matches('"').to_string();
        map.insert(key.to_string(), cleaned);
    }

    Ok(map)
}`,
    },
  ],
  go: [
    {
      id: 'go-adv-04',
      language: 'go',
      title: 'Thread-safe TTL cache',
      difficulty: 'advanced',
      category: 'types',
      indentStyle: 'tabs',
      license: 'original',
      code: `import (
\t"sync"
\t"time"
)

type cacheEntry[V any] struct {
\tvalue     V
\texpiresAt time.Time
}

type TTLCache[K comparable, V any] struct {
\tmu    sync.RWMutex
\titems map[K]cacheEntry[V]
}

func NewTTLCache[K comparable, V any]() *TTLCache[K, V] {
\treturn &TTLCache[K, V]{items: make(map[K]cacheEntry[V])}
}

func (c *TTLCache[K, V]) Set(key K, val V, ttl time.Duration) {
\tc.mu.Lock()
\tdefer c.mu.Unlock()
\tc.items[key] = cacheEntry[V]{value: val, expiresAt: time.Now().Add(ttl)}
}

func (c *TTLCache[K, V]) Get(key K) (V, bool) {
\tc.mu.RLock()
\tentry, ok := c.items[key]
\tc.mu.RUnlock()
\tif !ok || time.Now().After(entry.expiresAt) {
\t\tvar zero V
\t\treturn zero, false
\t}
\treturn entry.value, true
}`,
    },
  ],
  kotlin: [
    {
      id: 'kt-adv-04',
      language: 'kotlin',
      title: 'Result validator pipeline',
      difficulty: 'advanced',
      category: 'error-handling',
      indentStyle: 'spaces-4',
      license: 'original',
      code: `data class ConfigInput(
    val host: String,
    val portText: String,
    val timeoutMs: Int,
)

sealed interface ValidationOutcome {
    data class Valid(val host: String, val port: Int, val timeoutMs: Int) : ValidationOutcome
    data class Invalid(val errors: List<String>) : ValidationOutcome
}

fun validateConfig(input: ConfigInput): ValidationOutcome {
    val errors = mutableListOf<String>()
    val host = input.host.trim()
    if (host.isEmpty()) errors.add("host is required")

    val port = input.portText.trim().toIntOrNull()
    if (port == null || port !in 1..65535) {
        errors.add("port must be between 1 and 65535")
    }
    if (input.timeoutMs !in 100..60_000) {
        errors.add("timeoutMs must be between 100 and 60000")
    }

    return if (errors.isEmpty() && port != null) {
        ValidationOutcome.Valid(host, port, input.timeoutMs)
    } else {
        ValidationOutcome.Invalid(errors)
    }
}`,
    },
  ],
  swift: [
    {
      id: 'sw-adv-04',
      language: 'swift',
      title: 'Moving window statistics',
      difficulty: 'advanced',
      category: 'collections',
      indentStyle: 'spaces-4',
      license: 'original',
      code: `struct WindowStats {
    let min: Double
    let max: Double
    let mean: Double
}

enum StatsError: Error {
    case emptyInput
    case invalidWindow
}

func computeWindowStats(_ values: [Double], window: Int) throws -> [WindowStats] {
    guard !values.isEmpty else { throw StatsError.emptyInput }
    guard window >= 1 && window <= values.count else {
        throw StatsError.invalidWindow
    }

    var results: [WindowStats] = []
    for start in 0...(values.count - window) {
        let slice = values[start..<(start + window)]
        let lo = slice.min() ?? 0
        let hi = slice.max() ?? 0
        let avg = slice.reduce(0, +) / Double(window)
        results.append(WindowStats(min: lo, max: hi, mean: avg))
    }
    return results
}`,
    },
  ],
  php: [
    {
      id: 'php-adv-04',
      language: 'php',
      title: 'CSV line parser helper',
      difficulty: 'advanced',
      category: 'utility',
      indentStyle: 'spaces-4',
      license: 'original',
      code: `<?php

declare(strict_types=1);

final class CsvReader
{
    /** @return list<array<string, string>> */
    public static function parseRows(string $content): array
    {
        $lines = preg_split('/\\r\\n|\\n|\\r/', trim($content)) ?: [];
        if (count($lines) < 2) {
            return [];
        }

        $headers = array_map('trim', str_getcsv($lines[0]));
        $rows = [];

        foreach (array_slice($lines, 1) as $line) {
            if (trim($line) === '') {
                continue;
            }
            $values = str_getcsv($line);
            $record = [];
            foreach ($headers as $idx => $name) {
                $record[$name] = isset($values[$idx]) ? trim($values[$idx]) : '';
            }
            $rows[] = $record;
        }

        return $rows;
    }
}`,
    },
  ],
  ruby: [
    {
      id: 'rb-adv-04',
      language: 'ruby',
      title: 'Simple LRU cache class',
      difficulty: 'advanced',
      category: 'types',
      indentStyle: 'spaces-2',
      license: 'original',
      code: `class LruCache
  def initialize(capacity)
    raise ArgumentError, 'capacity must be positive' if capacity < 1

    @capacity = capacity
    @store = {}
  end

  def fetch(key, default = nil)
    return default unless @store.key?(key)

    value = @store.delete(key)
    @store[key] = value
    value
  end

  def store(key, value)
    @store.delete(key)
    @store[key] = value
    @store.shift if @store.size > @capacity
    value
  end

  def size
    @store.size
  end

  def clear
    @store.clear
  end
end`,
    },
  ],
  sql: [
    {
      id: 'sql-adv-04',
      language: 'sql',
      title: 'Session summary CTE report',
      difficulty: 'advanced',
      category: 'utility',
      indentStyle: 'spaces-2',
      license: 'original',
      code: `-- Weekly summary combining average speed, accuracy, and top score per language.
WITH recent_sessions AS (
  SELECT
    language,
    wpm,
    accuracy,
    created_at
  FROM sessions
  WHERE accuracy >= 80.0
    AND active_ms >= 10000
),
ranked AS (
  SELECT
    language,
    wpm,
    accuracy,
    ROW_NUMBER() OVER (PARTITION BY language ORDER BY wpm DESC) AS rn
  FROM recent_sessions
)
SELECT
  r.language,
  COUNT(*) AS session_count,
  ROUND(AVG(r.wpm), 1) AS avg_wpm,
  ROUND(AVG(r.accuracy), 1) AS avg_accuracy,
  MAX(CASE WHEN r.rn = 1 THEN r.wpm END) AS best_wpm
FROM ranked r
GROUP BY r.language
HAVING COUNT(*) >= 3
ORDER BY avg_wpm DESC, r.language ASC;`,
    },
  ],
  bash: [
    {
      id: 'sh-adv-04',
      language: 'bash',
      title: 'Safe release check script',
      difficulty: 'advanced',
      category: 'utility',
      indentStyle: 'spaces-2',
      license: 'original',
      code: `#!/usr/bin/env bash
set -euo pipefail

# Runs formatting, lint, tests, and build in sequence with clear status output.
readonly ROOT_DIR="$(cd "$(dirname "\${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

step() {
  local label="$1"
  shift
  printf "\\n==> %s\\n" "$label"
  "$@"
}

require_cmd() {
  command -v "$1" >/dev/null 2>&1 || {
    printf "Missing required tool: %s\\n" "$1" >&2
    exit 1
  }
}

require_cmd node
require_cmd npm

step "Format check" npm run format:check
step "Lint" npm run lint
step "Unit tests" npm test
step "Production build" npm run build
printf "\\nAll checks passed.\\n"`,
    },
  ],
  html: [
    {
      id: 'html-adv-04',
      language: 'html',
      title: 'Accessible settings form',
      difficulty: 'advanced',
      category: 'markup',
      indentStyle: 'spaces-2',
      license: 'original',
      code: `<section aria-labelledby="prefs-heading">
  <h2 id="prefs-heading">Practice preferences</h2>
  <form id="prefs-form">
    <fieldset>
      <legend>Caret style</legend>
      <label>
        <input type="radio" name="caret" value="line" checked />
        Line
      </label>
      <label>
        <input type="radio" name="caret" value="block" />
        Block
      </label>
      <label>
        <input type="radio" name="caret" value="underline" />
        Underline
      </label>
    </fieldset>

    <label for="font-size">Font size (px)</label>
    <input id="font-size" name="fontSize" type="number" min="14" max="36" value="20" />

    <div class="actions">
      <button type="reset">Reset defaults</button>
      <button type="submit">Save locally</button>
    </div>
  </form>
</section>`,
    },
  ],
  css: [
    {
      id: 'css-adv-04',
      language: 'css',
      title: 'Editor surface theme block',
      difficulty: 'advanced',
      category: 'markup',
      indentStyle: 'spaces-2',
      license: 'original',
      code: `/* Accessible code panel layout with contained horizontal overflow. */
.code-panel {
  position: relative;
  border-radius: 14px;
  border: 1px solid var(--border);
  background-color: var(--code-surface);
  box-shadow: var(--shelf-shadow);
  overflow: hidden;
}

.code-scroll {
  overflow: auto;
  max-height: clamp(22rem, 56vh, 36rem);
  padding: 1rem 0;
  scrollbar-gutter: stable;
}

.code-row {
  display: flex;
  align-items: baseline;
  white-space: pre;
  min-width: 100%;
  border-left: 2px solid transparent;
}

.code-row.is-active {
  background-color: var(--code-active-line);
  border-left-color: var(--caret-color);
}

.code-row.is-active ~ .code-row {
  opacity: 0.88;
}`,
    },
  ],
  json: [
    {
      id: 'json-adv-04',
      language: 'json',
      title: 'Multi-language catalog config',
      difficulty: 'advanced',
      category: 'collections',
      indentStyle: 'spaces-2',
      license: 'original',
      code: `{
  "schemaVersion": 1,
  "product": "InTab Keys",
  "privacy": {
    "accounts": false,
    "telemetry": false,
    "localOnly": true
  },
  "defaults": {
    "mode": "code",
    "format": "completion",
    "difficulty": "beginner",
    "autoIndent": false
  },
  "languages": [
    { "id": "python", "indent": "spaces-4", "grammar": "python" },
    { "id": "typescript", "indent": "spaces-2", "grammar": "typescript" },
    { "id": "rust", "indent": "spaces-4", "grammar": "rust" },
    { "id": "go", "indent": "tabs", "grammar": "go" },
    { "id": "sql", "indent": "spaces-2", "grammar": "sql" }
  ],
  "limits": {
    "maxCustomChars": 20000,
    "recentMemoryCap": 64
  }
}`,
    },
  ],
};
