import type { CodeExercise } from '../types.ts';

export const PYTHON_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'py-beg-01',
    language: 'python',
    title: 'Clamp number',
    difficulty: 'beginner',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `def clamp(value, low, high):
    if value < low:
        return low
    if value > high:
        return high
    return value`,
  },
  {
    id: 'py-beg-02',
    language: 'python',
    title: 'Filter positive values',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `def positives(numbers):
    result = []
    for num in numbers:
        if num > 0:
            result.append(num)
    return result`,
  },
  {
    id: 'py-beg-03',
    language: 'python',
    title: 'Normalize username',
    difficulty: 'beginner',
    category: 'utility',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `def normalize_user(raw_name):
    cleaned = raw_name.strip().lower()
    return cleaned.replace(" ", "_")`,
  },
  {
    id: 'py-int-01',
    language: 'python',
    title: 'Word frequency dict',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `def count_words(text: str) -> dict[str, int]:
    counts: dict[str, int] = {}
    for word in text.lower().split():
        counts[word] = counts.get(word, 0) + 1
    return counts`,
  },
  {
    id: 'py-int-02',
    language: 'python',
    title: 'Dataclass record',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `from dataclasses import dataclass

@dataclass(frozen=True)
class SessionSummary:
    wpm: float
    accuracy: float
    errors: int

    def passed(self, min_acc: float = 95.0) -> bool:
        return self.accuracy >= min_acc`,
  },
  {
    id: 'py-int-03',
    language: 'python',
    title: 'Safe integer parse',
    difficulty: 'intermediate',
    category: 'error-handling',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `def parse_int(value: str, fallback: int = 0) -> int:
    try:
        return int(value.strip())
    except ValueError:
        return fallback`,
  },
  {
    id: 'py-adv-01',
    language: 'python',
    title: 'Chunk generator',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `from collections.abc import Iterable, Iterator
from typing import TypeVar

T = TypeVar("T")

def batched(items: Iterable[T], size: int) -> Iterator[list[T]]:
    if size < 1:
        raise ValueError("size must be positive")
    buf: list[T] = []
    for item in items:
        buf.append(item)
        if len(buf) == size:
            yield buf
            buf = []
    if buf:
        yield buf`,
  },
  {
    id: 'py-adv-02',
    language: 'python',
    title: 'Group items by key',
    difficulty: 'advanced',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `from collections import defaultdict

def group_by(items, key_fn):
    groups = defaultdict(list)
    for item in items:
        groups[key_fn(item)].append(item)
    return dict(groups)`,
  },
  {
    id: 'py-adv-03',
    language: 'python',
    title: 'Retry decorator',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `from functools import wraps

def retry(attempts: int = 3):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            for i in range(attempts):
                try:
                    return fn(*args, **kwargs)
                except RuntimeError:
                    if i == attempts - 1:
                        raise
        return wrapper
    return decorator`,
  },
];

export const JAVASCRIPT_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'js-beg-01',
    language: 'javascript',
    title: 'Capitalize word',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `function capitalize(word) {
  if (!word) return '';
  return word[0].toUpperCase() + word.slice(1);
}`,
  },
  {
    id: 'js-beg-02',
    language: 'javascript',
    title: 'Sum scores',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `const sumScores = (scores) => {
  let total = 0;
  for (const score of scores) {
    total += score;
  }
  return total;
};`,
  },
  {
    id: 'js-beg-03',
    language: 'javascript',
    title: 'Range check',
    difficulty: 'beginner',
    category: 'control-flow',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `function inRange(value, min, max) {
  return value >= min && value <= max;
}`,
  },
  {
    id: 'js-int-01',
    language: 'javascript',
    title: 'Group by property',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `function groupBy(items, key) {
  return items.reduce((acc, item) => {
    const bucket = item[key];
    if (!acc[bucket]) acc[bucket] = [];
    acc[bucket].push(item);
    return acc;
  }, {});
}`,
  },
  {
    id: 'js-int-02',
    language: 'javascript',
    title: 'Debounce helper',
    difficulty: 'intermediate',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `function debounce(fn, delayMs) {
  let timer = null;
  return (...args) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delayMs);
  };
}`,
  },
  {
    id: 'js-int-03',
    language: 'javascript',
    title: 'Safe JSON parse',
    difficulty: 'intermediate',
    category: 'error-handling',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `function readJson(raw, fallback = null) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}`,
  },
  {
    id: 'js-adv-01',
    language: 'javascript',
    title: 'Event emitter class',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `class Emitter {
  #listeners = new Map();

  on(event, handler) {
    const list = this.#listeners.get(event) ?? [];
    list.push(handler);
    this.#listeners.set(event, list);
    return () => this.off(event, handler);
  }

  off(event, handler) {
    const list = this.#listeners.get(event);
    if (!list) return;
    this.#listeners.set(event, list.filter((fn) => fn !== handler));
  }

  emit(event, payload) {
    for (const fn of this.#listeners.get(event) ?? []) {
      fn(payload);
    }
  }
}`,
  },
  {
    id: 'js-adv-02',
    language: 'javascript',
    title: 'Unique sorted list',
    difficulty: 'advanced',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `export function uniqueSorted(values) {
  return [...new Set(values)].sort((a, b) => a - b);
}`,
  },
  {
    id: 'js-adv-03',
    language: 'javascript',
    title: 'Async retry loop',
    difficulty: 'advanced',
    category: 'error-handling',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `async function retryAsync(task, maxAttempts = 3) {
  let lastError;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await task(attempt);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}`,
  },
];

export const TYPESCRIPT_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'ts-beg-01',
    language: 'typescript',
    title: 'Typed greeting',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `function formatScore(wpm: number, acc: number): string {
  return \`\${Math.round(wpm)} WPM (\${acc.toFixed(1)}%)\`;
}`,
  },
  {
    id: 'ts-beg-02',
    language: 'typescript',
    title: 'User interface',
    difficulty: 'beginner',
    category: 'types',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `interface Profile {
  readonly id: string;
  name: string;
  active: boolean;
}

function isActive(profile: Profile): boolean {
  return profile.active && profile.name.length > 0;
}`,
  },
  {
    id: 'ts-beg-03',
    language: 'typescript',
    title: 'Average helper',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `function mean(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const total = values.reduce((sum, n) => sum + n, 0);
  return total / values.length;
}`,
  },
  {
    id: 'ts-int-01',
    language: 'typescript',
    title: 'Result union type',
    difficulty: 'intermediate',
    category: 'error-handling',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `type Result<T, E = string> =
  | { ok: true; value: T }
  | { ok: false; error: E };

function unwrapOr<T>(result: Result<T>, fallback: T): T {
  return result.ok ? result.value : fallback;
}`,
  },
  {
    id: 'ts-int-02',
    language: 'typescript',
    title: 'Pick object keys',
    difficulty: 'intermediate',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `function pick<T extends object, K extends keyof T>(
  source: T,
  keys: readonly K[]
): Pick<T, K> {
  const out = {} as Pick<T, K>;
  for (const key of keys) {
    out[key] = source[key];
  }
  return out;
}`,
  },
  {
    id: 'ts-int-03',
    language: 'typescript',
    title: 'Exhaustive switch',
    difficulty: 'intermediate',
    category: 'control-flow',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `type Theme = 'light' | 'dark';

function nextTheme(current: Theme): Theme {
  switch (current) {
    case 'light':
      return 'dark';
    case 'dark':
      return 'light';
  }
}`,
  },
  {
    id: 'ts-adv-01',
    language: 'typescript',
    title: 'Generic memoize',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `function memoize<K extends string | number, V>(
  compute: (key: K) => V
): (key: K) => V {
  const cache = new Map<K, V>();
  return (key: K) => {
    if (cache.has(key)) return cache.get(key) as V;
    const value = compute(key);
    cache.set(key, value);
    return value;
  };
}`,
  },
  {
    id: 'ts-adv-02',
    language: 'typescript',
    title: 'Type guard predicate',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `interface Entry {
  id: string;
  count: number;
}

function isEntry(value: unknown): value is Entry {
  if (typeof value !== 'object' || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.id === 'string' && typeof record.count === 'number';
}`,
  },
  {
    id: 'ts-adv-03',
    language: 'typescript',
    title: 'Mapped partial patch',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `type Patch<T> = {
  [K in keyof T]?: T[K];
};

function mergeConfig<T extends object>(base: T, patch: Patch<T>): T {
  return { ...base, ...patch };
}`,
  },
];

export const PHP_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'php-beg-01',
    language: 'php',
    title: 'Clamp number',
    difficulty: 'beginner',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `<?php

function clamp(int $value, int $min, int $max): int
{
    return max($min, min($max, $value));
}`,
  },
  {
    id: 'php-beg-02',
    language: 'php',
    title: 'Greeting helper',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `<?php

function greet(string $name): string
{
    $clean = trim($name);
    return $clean === '' ? 'Hello!' : "Hello, {$clean}!";
}`,
  },
  {
    id: 'php-beg-03',
    language: 'php',
    title: 'Sum positive items',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `<?php

function sumPositive(array $items): int
{
    $sum = 0;
    foreach ($items as $item) {
        if ($item > 0) {
            $sum += $item;
        }
    }
    return $sum;
}`,
  },
  {
    id: 'php-int-01',
    language: 'php',
    title: 'Readonly value object',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `<?php

final readonly class Point
{
    public function __construct(
        public float $x,
        public float $y,
    ) {}

    public function norm(): float
    {
        return sqrt($this->x ** 2 + $this->y ** 2);
    }
}`,
  },
  {
    id: 'php-int-02',
    language: 'php',
    title: 'Array filter and map',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `<?php

function cleanTags(array $tags): array
{
    $trimmed = array_map('trim', $tags);
    $nonEmpty = array_filter($trimmed, fn(string $t) => $t !== '');
    return array_values(array_unique($nonEmpty));
}`,
  },
  {
    id: 'php-int-03',
    language: 'php',
    title: 'Match expression',
    difficulty: 'intermediate',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `<?php

function httpLabel(int $code): string
{
    return match ($code) {
        200 => 'OK',
        400 => 'Bad Request',
        404 => 'Not Found',
        default => 'Unknown',
    };
}`,
  },
  {
    id: 'php-adv-01',
    language: 'php',
    title: 'Safe JSON decode',
    difficulty: 'advanced',
    category: 'error-handling',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `<?php

function decodePayload(string $json): ?array
{
    try {
        $data = json_decode($json, true, 512, JSON_THROW_ON_ERROR);
        return is_array($data) ? $data : null;
    } catch (JsonException) {
        return null;
    }
}`,
  },
  {
    id: 'php-adv-02',
    language: 'php',
    title: 'Word frequency map',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `<?php

function wordFrequency(string $text): array
{
    $words = preg_split('/\\s+/', strtolower(trim($text))) ?: [];
    $counts = [];
    foreach ($words as $word) {
        $counts[$word] = ($counts[$word] ?? 0) + 1;
    }
    arsort($counts);
    return $counts;
}`,
  },
  {
    id: 'php-adv-03',
    language: 'php',
    title: 'Backed enum helper',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `<?php

enum Difficulty: string
{
    case Beginner = 'beginner';
    case Intermediate = 'intermediate';
    case Advanced = 'advanced';

    public function label(): string
    {
        return ucfirst($this->value);
    }
}`,
  },
];

export const RUBY_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'rb-beg-01',
    language: 'ruby',
    title: 'Clamp value',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `def clamp(value, min_val, max_val)
  return min_val if value < min_val
  return max_val if value > max_val

  value
end`,
  },
  {
    id: 'rb-beg-02',
    language: 'ruby',
    title: 'Select even numbers',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `def even_numbers(items)
  items.select { |n| n.even? }
end`,
  },
  {
    id: 'rb-beg-03',
    language: 'ruby',
    title: 'Format display name',
    difficulty: 'beginner',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `def display_name(first, last)
  [first, last].map(&:strip).reject(&:empty?).join(' ')
end`,
  },
  {
    id: 'rb-int-01',
    language: 'ruby',
    title: 'Word tally hash',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `def word_counts(sentence)
  counts = Hash.new(0)
  sentence.downcase.split.each do |word|
    counts[word] += 1
  end
  counts
end`,
  },
  {
    id: 'rb-int-02',
    language: 'ruby',
    title: 'Counter class',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `class Counter
  attr_reader :value

  def initialize(start = 0)
    @value = start
  end

  def step(delta = 1)
    @value += delta
  end
end`,
  },
  {
    id: 'rb-int-03',
    language: 'ruby',
    title: 'Safe integer parse',
    difficulty: 'intermediate',
    category: 'error-handling',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `def parse_int(raw, fallback: 0)
  Integer(raw.to_s.strip, 10)
rescue ArgumentError
  fallback
end`,
  },
  {
    id: 'rb-adv-01',
    language: 'ruby',
    title: 'Group and sort',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `def index_by_length(words)
  words
    .group_by(&:length)
    .sort_by { |len, _| len }
    .to_h
end`,
  },
  {
    id: 'rb-adv-02',
    language: 'ruby',
    title: 'Simple module mixin',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `module Loggable
  def log(message)
    prefix = self.class.name
    "[#{prefix}] #{message}"
  end
end

class Runner
  include Loggable
end`,
  },
  {
    id: 'rb-adv-03',
    language: 'ruby',
    title: 'Sliding window average',
    difficulty: 'advanced',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `def moving_avg(values, size)
  raise ArgumentError, 'bad size' if size < 1

  values.each_cons(size).map do |window|
    window.sum.to_f / size
  end
end`,
  },
];
