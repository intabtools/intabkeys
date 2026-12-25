import type { CodeDifficulty } from '../../core/index.ts';
import type { CodeExercise, CodeIndentStyle, CodeLanguageId } from './types.ts';

export interface IdiomTemplate {
  readonly family: string;
  readonly language: CodeLanguageId;
  readonly constructIds: readonly string[];
  readonly category: CodeExercise['category'];
  readonly minDifficulty: CodeDifficulty;
  readonly title: (ctx: IdiomContext) => string;
  readonly build: (ctx: IdiomContext) => string;
}

export interface IdiomContext {
  readonly name: string;
  readonly Name: string;
  readonly item: string;
  readonly items: string;
  readonly field: string;
  readonly limit: number;
  readonly min: number;
  readonly tag: string;
}

const DIFF_RANK: Readonly<Record<CodeDifficulty, number>> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

const IDIOM_DOMAINS = [
  { name: 'metrics', item: 'sample', items: 'samples', field: 'value' },
  { name: 'cache', item: 'entry', items: 'entries', field: 'size' },
  { name: 'ledger', item: 'charge', items: 'charges', field: 'amount' },
  { name: 'queue', item: 'job', items: 'jobs', field: 'priority' },
  { name: 'router', item: 'route', items: 'routes', field: 'latency' },
  { name: 'parser', item: 'token', items: 'tokens', field: 'offset' },
  { name: 'sensor', item: 'reading', items: 'readings', field: 'level' },
  { name: 'store', item: 'record', items: 'records', field: 'weight' },
  { name: 'worker', item: 'task', items: 'tasks', field: 'budget' },
  { name: 'buffer', item: 'frame', items: 'frames', field: 'bytes' },
] as const;

const IDIOM_TAGS = ['ok', 'ready', 'stale', 'hot', 'cold', 'sync', 'done', 'skip'] as const;

function cap(s: string): string {
  return s.length > 0 ? `${s[0]?.toUpperCase()}${s.slice(1)}` : s;
}

function getIndent(language: CodeLanguageId): CodeIndentStyle {
  if (language === 'go') return 'tabs';
  if (
    language === 'javascript' ||
    language === 'typescript' ||
    language === 'ruby' ||
    language === 'sql' ||
    language === 'bash' ||
    language === 'html' ||
    language === 'css' ||
    language === 'json'
  ) {
    return 'spaces-2';
  }
  return 'spaces-4';
}

export const IDIOM_TEMPLATES: readonly IdiomTemplate[] = [
  // C
  {
    family: 'c-pointers-structs',
    language: 'c',
    constructIds: ['c:pointers', 'c:structs', 'c:control-flow'],
    category: 'types',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} pointer traversal`,
    build: (c) => `typedef struct {
    int ${c.field};
    int active;
} ${c.Name}Node;

int sum_active_${c.items}(const ${c.Name}Node *head, int count) {
    int total = 0;
    for (int i = 0; i < count; i++) {
        const ${c.Name}Node *cur = head + i;
        if (cur->active && cur->${c.field} >= ${c.min}) {
            total += cur->${c.field};
        }
    }
    return total;
}`,
  },
  {
    family: 'c-memory-safety',
    language: 'c',
    constructIds: ['c:memory', 'c:pointers', 'c:control-flow'],
    category: 'error-handling',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} heap buffer`,
    build: (c) => `#include <stdlib.h>

int *alloc_${c.items}(size_t n, int fill) {
    if (n == 0 || n > ${c.limit}U) return NULL;
    int *buf = (int *)malloc(n * sizeof(int));
    if (!buf) return NULL;
    for (size_t i = 0; i < n; i++) {
        buf[i] = fill;
    }
    return buf;
}`,
  },
  {
    family: 'c-bitwise-flags',
    language: 'c',
    constructIds: ['c:bitwise', 'c:functions'],
    category: 'syntax',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} bitmask ops`,
    build: (
      c
    ) => `unsigned int update_${c.item}_flags(unsigned int flags, unsigned int mask, int on) {
    unsigned int shifted = (mask << ${(c.min % 4) + 1}) & 0xffU;
    if (on) {
        return flags | shifted;
    }
    return flags & ~shifted;
}`,
  },
  {
    family: 'c-fn-pointer',
    language: 'c',
    constructIds: ['c:fn-pointers', 'c:pointers'],
    category: 'functions',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} callback filter`,
    build: (c) => `typedef int (*${c.Name}Pred)(int);

int count_${c.items}(const int *arr, int len, ${c.Name}Pred pred) {
    int kept = 0;
    for (int i = 0; i < len; i++) {
        if (pred && pred(arr[i])) {
            kept++;
        }
    }
    return kept;
}`,
  },

  // C++
  {
    family: 'cpp-raii-class',
    language: 'cpp',
    constructIds: ['cpp:classes-raii', 'cpp:pointers-refs'],
    category: 'types',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} RAII guard`,
    build: (c) => `#include <memory>

class ${c.Name}Buffer {
public:
    explicit ${c.Name}Buffer(int cap) : cap_(cap), data_(std::make_unique<int[]>(cap)) {}
    int capacity() const noexcept { return cap_; }
    int *raw() const noexcept { return data_.get(); }

private:
    int cap_;
    std::unique_ptr<int[]> data_;
};`,
  },
  {
    family: 'cpp-stl-lambda',
    language: 'cpp',
    constructIds: ['cpp:stl-algorithms', 'cpp:lambdas', 'cpp:pointers-refs'],
    category: 'collections',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} STL filter`,
    build: (c) => `#include <algorithm>
#include <vector>

int count_valid_${c.items}(const std::vector<int>& ${c.items}) {
    auto in_bounds = [](int v) { return v >= ${c.min} && v <= ${c.limit}; };
    return static_cast<int>(std::count_if(${c.items}.begin(), ${c.items}.end(), in_bounds));
}`,
  },
  {
    family: 'cpp-template-fn',
    language: 'cpp',
    constructIds: ['cpp:templates', 'cpp:pointers-refs'],
    category: 'functions',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} clamp template`,
    build: (c) => `template <typename T>
constexpr T clamp_${c.item}(const T& value, const T& lo, const T& hi) {
    if (value < lo) return lo;
    if (value > hi) return hi;
    return value;
}`,
  },
  {
    family: 'cpp-concepts-ranges',
    language: 'cpp',
    constructIds: ['cpp:concepts-ranges', 'cpp:templates', 'cpp:lambdas'],
    category: 'syntax',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} concept & range`,
    build: (c) => `#include <concepts>
#include <ranges>
#include <vector>

template <typename T>
concept ${c.Name}Value = std::integral<T> || std::floating_point<T>;

template <${c.Name}Value T>
std::vector<T> take_valid_${c.items}(const std::vector<T>& input) {
    auto view = input | std::views::filter([](T v) { return v >= static_cast<T>(${c.min}); });
    return std::vector<T>(view.begin(), view.end());
}`,
  },

  // Rust
  {
    family: 'rust-enum-match',
    language: 'rust',
    constructIds: ['rust:enums-match', 'rust:ownership'],
    category: 'types',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} enum match`,
    build: (c) => `enum ${c.Name}State {
    Idle,
    Active(u32),
    Failed(&'static str),
}

fn describe_${c.item}(state: &${c.Name}State) -> &'static str {
    match state {
        ${c.Name}State::Idle => "idle",
        ${c.Name}State::Active(n) if *n > ${c.limit} => "high",
        ${c.Name}State::Active(_) => "${c.tag}",
        ${c.Name}State::Failed(msg) => msg,
    }
}`,
  },
  {
    family: 'rust-trait-impl',
    language: 'rust',
    constructIds: ['rust:traits', 'rust:ownership'],
    category: 'types',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} trait impl`,
    build: (c) => `trait ${c.Name}Check {
    fn is_valid(&self) -> bool;
}

struct ${c.Name}Item {
    ${c.field}: i64,
}

impl ${c.Name}Check for ${c.Name}Item {
    fn is_valid(&self) -> bool {
        self.${c.field} >= ${c.min} && self.${c.field} <= ${c.limit}
    }
}`,
  },
  {
    family: 'rust-lifetimes',
    language: 'rust',
    constructIds: ['rust:lifetimes', 'rust:ownership'],
    category: 'functions',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} slice lifetime`,
    build: (c) => `fn longest_${c.item}<'a>(left: &'a str, right: &'a str) -> &'a str {
    if left.len() >= right.len() {
        left
    } else {
        right
    }
}`,
  },
  {
    family: 'rust-result-iter',
    language: 'rust',
    constructIds: ['rust:result-option', 'rust:iterators'],
    category: 'collections',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} Result iterator`,
    build: (
      c
    ) => `fn parse_${c.items}(inputs: &[&str]) -> Result<Vec<i32>, std::num::ParseIntError> {
    inputs
        .iter()
        .map(|s| s.trim().parse::<i32>())
        .filter(|r| r.as_ref().map(|v| *v >= ${c.min}).unwrap_or(true))
        .collect()
}`,
  },

  // Go
  {
    family: 'go-interface-method',
    language: 'go',
    constructIds: ['go:interfaces', 'go:structs-methods', 'go:formatting-tabs'],
    category: 'types',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} interface`,
    build: (c) => `type ${c.Name}Checker interface {
\tValid() bool
}

type ${c.Name}Entry struct {
\tValue int
}

func (e ${c.Name}Entry) Valid() bool {
\treturn e.Value >= ${c.min} && e.Value <= ${c.limit}
}`,
  },
  {
    family: 'go-error-defer',
    language: 'go',
    constructIds: ['go:errors', 'go:defer', 'go:formatting-tabs'],
    category: 'error-handling',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} defer & error`,
    build: (c) => `func process${c.Name}(val int, cleanup func()) error {
\tdefer cleanup()
\tif val < ${c.min} || val > ${c.limit} {
\t\treturn fmt.Errorf("${c.name}: %d out of range", val)
\t}
\treturn nil
}`,
  },
  {
    family: 'go-goroutine-chan',
    language: 'go',
    constructIds: ['go:concurrency', 'go:control-flow', 'go:formatting-tabs'],
    category: 'syntax',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} channel fan-in`,
    build: (c) => `func collect${c.Name}(jobs []int) []int {
\tch := make(chan int, len(jobs))
\tfor _, v := range jobs {
\t\tgo func(n int) {
\t\t\tch <- n
\t\t}(v)
\t}
\tout := make([]int, 0, len(jobs))
\tfor range jobs {
\t\tout = append(out, <-ch)
\t}
\treturn out
}`,
  },

  // Python
  {
    family: 'py-comprehension',
    language: 'python',
    constructIds: ['python:comprehensions', 'python:functions'],
    category: 'collections',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} comprehension`,
    build: (c) => `def index_${c.items}(pairs: list[tuple[str, int]]) -> dict[str, int]:
    return {
        key.strip().lower(): val
        for key, val in pairs
        if ${c.min} <= val <= ${c.limit}
    }`,
  },
  {
    family: 'py-decorator',
    language: 'python',
    constructIds: ['python:decorators', 'python:functions'],
    category: 'functions',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} decorator`,
    build: (c) => `from functools import wraps

def clamp_${c.item}(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        result = fn(*args, **kwargs)
        return max(${c.min}, min(${c.limit}, result))
    return wrapper`,
  },
  {
    family: 'py-generator',
    language: 'python',
    constructIds: ['python:generators', 'python:control-flow'],
    category: 'functions',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} generator`,
    build: (c) => `def stream_${c.items}(values: list[int], limit: int = ${c.limit}):
    seen = 0
    for val in values:
        if val >= ${c.min}:
            yield val
            seen += 1
            if seen >= limit:
                return`,
  },
  {
    family: 'py-context-except',
    language: 'python',
    constructIds: ['python:context-managers', 'python:exceptions'],
    category: 'error-handling',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} with & except`,
    build: (c) => `def read_${c.item}(path: str) -> str:
    try:
        with open(path, "r", encoding="utf-8") as handle:
            return handle.read(${c.limit})
    except OSError as exc:
        return f"${c.tag}: {exc}"`,
  },

  // JavaScript
  {
    family: 'js-destructure-module',
    language: 'javascript',
    constructIds: ['js:destructuring', 'js:modules', 'js:templates-nullish'],
    category: 'syntax',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} destructure export`,
    build: (c) => `export function format${c.Name}({ label, ${c.field} = ${c.min}, ...rest }) {
  const safe = ${c.field} ?? 0;
  return {
    ...rest,
    label: \`[${c.tag}] \${label}\`,
    bounded: safe <= ${c.limit},
  };
}`,
  },
  {
    family: 'js-async-promise',
    language: 'javascript',
    constructIds: ['js:promises-async', 'js:functions-arrows'],
    category: 'error-handling',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} async loader`,
    build: (c) => `async function load${c.Name}(fetcher, id) {
  try {
    const data = await fetcher(id);
    if (!data || data.${c.field} > ${c.limit}) {
      return { ok: false, tag: '${c.tag}' };
    }
    return { ok: true, value: data.${c.field} };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}`,
  },
  {
    family: 'js-set-map',
    language: 'javascript',
    constructIds: ['js:collections', 'js:functions-arrows'],
    category: 'collections',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} Set & Map`,
    build: (c) => `const seen = new Set();
const byTag = new Map();
for (const entry of ${c.items}) {
  if (!seen.has(entry.id) && entry.${c.field} >= ${c.min}) {
    seen.add(entry.id);
    byTag.set(entry.id, entry.${c.field});
  }
}`,
  },

  // TypeScript
  {
    family: 'ts-generics-constraint',
    language: 'typescript',
    constructIds: ['ts:generics', 'ts:destructuring-modules'],
    category: 'functions',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} generic index`,
    build: (
      c
    ) => `export function index${c.Name}By<T extends Record<string, unknown>, K extends keyof T>(
  ${c.items}: readonly T[],
  key: K
): Map<T[K], T> {
  const map = new Map<T[K], T>();
  for (const ${c.item} of ${c.items}) {
    map.set(${c.item}[key], ${c.item});
  }
  return map;
}`,
  },
  {
    family: 'ts-narrowing-union',
    language: 'typescript',
    constructIds: ['ts:narrowing', 'ts:interfaces-types'],
    category: 'types',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} type guard`,
    build: (c) => `type ${c.Name}Input = string | number | { readonly ${c.field}: number };

function read${c.Name}(input: ${c.Name}Input): number {
  if (typeof input === 'number') return input;
  if (typeof input === 'string') return input.length;
  return input.${c.field};
}`,
  },
  {
    family: 'ts-async-mapped',
    language: 'typescript',
    constructIds: ['ts:async-typed', 'ts:utility-mapped'],
    category: 'types',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} mapped async`,
    build: (c) => `type ${c.Name}Patch<T> = {
  readonly [K in keyof T]?: T[K];
};

async function fetch${c.Name}(
  id: string
): Promise<Readonly<{ id: string; ${c.field}: number }>> {
  const fallback = { id, ${c.field}: ${c.min} };
  return Promise.resolve(fallback);
}`,
  },

  // Java
  {
    family: 'java-streams-lambda',
    language: 'java',
    constructIds: ['java:streams', 'java:generics'],
    category: 'collections',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} stream pipeline`,
    build: (c) => `List<String> labels = ${c.items}.stream()
    .filter(item -> item.${c.field}() >= ${c.min})
    .map(String::valueOf)
    .limit(${c.limit})
    .toList();`,
  },
  {
    family: 'java-try-resources',
    language: 'java',
    constructIds: ['java:exceptions', 'java:oop-records'],
    category: 'error-handling',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} try-with-resources`,
    build: (c) => `public static String read${c.Name}(Path path) throws IOException {
    try (BufferedReader reader = Files.newBufferedReader(path)) {
        String line = reader.readLine();
        return line == null ? "${c.tag}" : line.trim();
    }
}`,
  },

  // C#
  {
    family: 'cs-linq-pattern',
    language: 'csharp',
    constructIds: ['cs:linq', 'cs:pattern-matching'],
    category: 'collections',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} LINQ & switch`,
    build: (c) => `var active = ${c.items}
    .Where(x => x.${cap(c.field)} >= ${c.min} && x.${cap(c.field)} <= ${c.limit})
    .OrderByDescending(x => x.${cap(c.field)})
    .Select(x => x.${cap(c.field)} switch
    {
        > ${c.limit / 2} => "high",
        _ => "${c.tag}"
    })
    .ToList();`,
  },
  {
    family: 'cs-async-task',
    language: 'csharp',
    constructIds: ['cs:async', 'cs:nullable'],
    category: 'error-handling',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} async task`,
    build: (c) => `public static async Task<string> Load${c.Name}Async(Func<Task<string?>> fetch)
{
    string? raw = await fetch();
    return string.IsNullOrWhiteSpace(raw) ? "${c.tag}" : raw.Trim();
}`,
  },

  // Kotlin
  {
    family: 'kt-sealed-when',
    language: 'kotlin',
    constructIds: ['kt:sealed-when', 'kt:functions-vals'],
    category: 'types',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} sealed when`,
    build: (c) => `sealed interface ${c.Name}Result {
    data class Ok(val ${c.field}: Int) : ${c.Name}Result
    data class Fail(val reason: String) : ${c.Name}Result
}

fun format${c.Name}(res: ${c.Name}Result): String = when (res) {
    is ${c.Name}Result.Ok -> "${c.tag}:\${res.${c.field}}"
    is ${c.Name}Result.Fail -> res.reason
}`,
  },
  {
    family: 'kt-extension-suspend',
    language: 'kotlin',
    constructIds: ['kt:extensions', 'kt:coroutines'],
    category: 'functions',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} extension & suspend`,
    build: (c) => `fun Int.clampTo${c.Name}(): Int = this.coerceIn(${c.min}, ${c.limit})

suspend fun fetch${c.Name}(loader: suspend () -> Int?): Int {
    val raw = loader() ?: return ${c.min}
    return raw.clampTo${c.Name}()
}`,
  },

  // Swift
  {
    family: 'swift-enum-protocol',
    language: 'swift',
    constructIds: ['swift:protocols-structs', 'swift:enums-switch'],
    category: 'types',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} protocol & enum`,
    build: (c) => `protocol ${c.Name}Validatable {
    var isValid: Bool { get }
}

enum ${c.Name}Status {
    case ok(Int)
    case rejected(String)
}

func label(for status: ${c.Name}Status) -> String {
    switch status {
    case .ok(let v): return "${c.tag}:\\(v)"
    case .rejected(let msg): return msg
    }
}`,
  },
  {
    family: 'swift-async-throws',
    language: 'swift',
    constructIds: ['swift:async-throws', 'swift:optionals-guard'],
    category: 'error-handling',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} async throws`,
    build: (c) => `func load${c.Name}(fetch: () async throws -> Int?) async throws -> Int {
    guard let value = try await fetch(), value >= ${c.min} else {
        return ${c.min}
    }
    return min(value, ${c.limit})
}`,
  },

  // PHP
  {
    family: 'php-match-arrow',
    language: 'php',
    constructIds: ['php:match-arrows', 'php:variables-funcs'],
    category: 'functional' as CodeExercise['category'],
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} match & arrow`,
    build: (c) => `<?php

function classify_${c.item}(int $${c.field}): string
{
    return match (true) {
        $${c.field} < ${c.min} => 'low',
        $${c.field} > ${c.limit} => 'high',
        default => '${c.tag}',
    };
}

$labels = array_map(fn (int $v): string => classify_${c.item}($v), [${c.min}, ${c.limit}]);`,
  },
  {
    family: 'php-namespace-exception',
    language: 'php',
    constructIds: ['php:namespaces', 'php:oop-readonly'],
    category: 'error-handling',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} namespace & try`,
    build: (c) => `<?php

namespace App\\${c.Name};

use InvalidArgumentException;

function assert_${c.item}(int $${c.field}): void
{
    if ($${c.field} < ${c.min} || $${c.field} > ${c.limit}) {
        throw new InvalidArgumentException('${c.tag}: out of bounds');
    }
}`,
  },

  // Ruby
  {
    family: 'ruby-module-mixin',
    language: 'ruby',
    constructIds: ['ruby:classes-modules', 'ruby:methods-kwargs'],
    category: 'types',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} module mixin`,
    build: (c) => `module ${c.Name}Bounds
  def within_bounds?(val, min: ${c.min}, max: ${c.limit})
    val >= min && val <= max
  end
end

class ${c.Name}Item
  include ${c.Name}Bounds
  attr_reader :${c.field}

  def initialize(${c.field}:)
    @${c.field} = ${c.field}
  end
end`,
  },
  {
    family: 'ruby-rescue-lambda',
    language: 'ruby',
    constructIds: ['ruby:rescue', 'ruby:lambdas'],
    category: 'error-handling',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} rescue & lambda`,
    build: (c) => `clamp = ->(v) { [[v, ${c.min}].max, ${c.limit}].min }

def safe_read_${c.item}(val, handler)
  raise ArgumentError, '${c.tag}' if val.nil?
  handler.call(val)
rescue ArgumentError
  ${c.min}
ensure
  nil
end`,
  },

  // SQL
  {
    family: 'sql-cte-window',
    language: 'sql',
    constructIds: ['sql:cte-window', 'sql:select-filter'],
    category: 'collections',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} CTE & window`,
    build: (c) => `WITH ranked_${c.items} AS (
  SELECT
    id,
    category,
    ${c.field},
    ROW_NUMBER() OVER (PARTITION BY category ORDER BY ${c.field} DESC) AS rn
  FROM ${c.items}
  WHERE ${c.field} >= ${c.min}
)
SELECT id, category, ${c.field}
FROM ranked_${c.items}
WHERE rn <= ${Math.max(1, c.min % 5)}
ORDER BY ${c.field} DESC;`,
  },
  {
    family: 'sql-join-aggregate',
    language: 'sql',
    constructIds: ['sql:joins-case', 'sql:aggregates'],
    category: 'collections',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} JOIN & HAVING`,
    build: (c) => `SELECT
  p.group_name,
  COUNT(i.id) AS total_items,
  AVG(i.${c.field}) AS avg_${c.field}
FROM ${c.items} i
INNER JOIN ${c.name}_groups p ON p.id = i.group_id
WHERE i.status = '${c.tag}'
GROUP BY p.group_name
HAVING AVG(i.${c.field}) <= ${c.limit}
ORDER BY total_items DESC;`,
  },

  // Bash
  {
    family: 'bash-strict-getopts',
    language: 'bash',
    constructIds: ['bash:strict-traps', 'bash:expansion-arrays'],
    category: 'control-flow',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} getopts & trap`,
    build: (c) => `#!/usr/bin/env bash
set -euo pipefail

trap 'echo "cleanup ${c.name}" >&2' EXIT
limit="${c.limit}"
while getopts ":l:t:" opt; do
  case "$opt" in
    l) limit="$OPTARG" ;;
    t) tag="$OPTARG" ;;
    *) echo "usage: ${c.name} [-l limit] [-t tag]" >&2; exit 2 ;;
  esac
done
printf "%s: limit=%s\\n" "\${tag:-${c.tag}}" "$limit"`,
  },
  {
    family: 'bash-array-expansion',
    language: 'bash',
    constructIds: ['bash:expansion-arrays', 'bash:conditionals-loops'],
    category: 'collections',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} array loop`,
    build: (c) => `items=("${c.tag}" "${c.item}" "${c.name}")
for idx in "\${!items[@]}"; do
  label="\${items[$idx]}"
  if [[ -n "$label" ]]; then
    printf "%d: %s (max %d)\\n" "$idx" "$label" "${c.limit}"
  fi
done`,
  },

  // HTML
  {
    family: 'html-landmarks-a11y',
    language: 'html',
    constructIds: ['html:landmarks', 'html:forms-a11y'],
    category: 'markup',
    minDifficulty: 'beginner',
    title: (c) => `${c.Name} landmark nav`,
    build: (c) => `<nav aria-label="${c.Name} navigation">
  <ul>
    <li><a href="#${c.name}">${c.Name}</a></li>
    <li><a href="#${c.items}">${cap(c.items)}</a></li>
  </ul>
</nav>
<main id="${c.name}">
  <section aria-labelledby="${c.item}-heading">
    <h1 id="${c.item}-heading">${c.Name} status: ${c.tag}</h1>
  </section>
</main>`,
  },
  {
    family: 'html-dialog-template',
    language: 'html',
    constructIds: ['html:interactive', 'html:forms-a11y'],
    category: 'markup',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} dialog & details`,
    build: (c) => `<dialog id="${c.item}-dialog" aria-labelledby="${c.item}-title">
  <h2 id="${c.item}-title">${c.Name} options</h2>
  <details>
    <summary>Limits (${c.min} to ${c.limit})</summary>
    <p>Current state: <code>${c.tag}</code></p>
  </details>
  <form method="dialog">
    <button type="submit">Close</button>
  </form>
</dialog>`,
  },

  // CSS
  {
    family: 'css-container-keyframes',
    language: 'css',
    constructIds: ['css:queries-motion', 'css:tokens-functions'],
    category: 'markup',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} container query`,
    build: (c) => `@container ${c.name} (min-width: ${c.limit}px) {
  .${c.item}-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: clamp(0.5rem, 1vw, 1rem);
  }
}

@media (prefers-reduced-motion: reduce) {
  .${c.item}-grid {
    transition: none;
  }
}`,
  },
  {
    family: 'css-has-selector',
    language: 'css',
    constructIds: ['css:selectors', 'css:layout-flex-grid'],
    category: 'markup',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} :has() selector`,
    build: (c) => `.${c.item}-card:has([data-state="${c.tag}"]) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-color: var(--accent);
}

.${c.item}-card:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}`,
  },

  // JSON
  {
    family: 'json-schema-doc',
    language: 'json',
    constructIds: ['json:schema-patterns', 'json:nested-config'],
    category: 'markup',
    minDifficulty: 'advanced',
    title: (c) => `${c.Name} JSON Schema`,
    build: (c) => `{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "type": "object",
  "required": ["id", "${c.field}"],
  "properties": {
    "id": { "type": "string", "pattern": "^[a-z0-9_-]+$" },
    "${c.field}": { "type": "integer", "minimum": ${c.min}, "maximum": ${c.limit} },
    "tag": { "const": "${c.tag}" }
  }
}`,
  },
  {
    family: 'json-nested-bundle',
    language: 'json',
    constructIds: ['json:objects-arrays', 'json:nested-config'],
    category: 'markup',
    minDifficulty: 'intermediate',
    title: (c) => `${c.Name} nested payload`,
    build: (c) => `{
  "service": "${c.name}",
  "enabled": true,
  "status": "${c.tag}",
  "limits": {
    "min": ${c.min},
    "max": ${c.limit},
    "retries": null
  },
  "tags": ["${c.item}", "${c.items}"]
}`,
  },
];

export function getIdiomTemplatesForLanguage(
  language: CodeLanguageId,
  options?: { readonly difficulty?: CodeDifficulty; readonly constructId?: string | null }
): readonly IdiomTemplate[] {
  let list = IDIOM_TEMPLATES.filter((t) => t.language === language);
  if (options?.constructId) {
    const byConstruct = list.filter((t) => t.constructIds.includes(options.constructId as string));
    if (byConstruct.length > 0) return byConstruct;
  }
  if (options?.difficulty) {
    const rank = DIFF_RANK[options.difficulty];
    const matched = list.filter((t) => DIFF_RANK[t.minDifficulty] <= rank);
    if (matched.length > 0) list = matched;
  }
  return list;
}

export function getAllIdiomFamilyCounts(): Readonly<Record<CodeLanguageId, number>> {
  const counts: Record<string, number> = {};
  for (const t of IDIOM_TEMPLATES) {
    counts[t.language] = (counts[t.language] ?? 0) + 1;
  }
  return counts as Record<CodeLanguageId, number>;
}

export function buildIdiomExercise(
  template: IdiomTemplate,
  difficulty: CodeDifficulty,
  seed: number,
  rng: () => number
): CodeExercise {
  const d = IDIOM_DOMAINS[Math.floor(rng() * IDIOM_DOMAINS.length)] ?? IDIOM_DOMAINS[0];
  const min = 1 + Math.floor(rng() * 32);
  const limit = min + 25 + Math.floor(rng() * 220);
  const tag = IDIOM_TAGS[Math.floor(rng() * IDIOM_TAGS.length)] ?? 'ok';

  const ctx: IdiomContext = {
    name: d.name,
    Name: cap(d.name),
    item: d.item,
    items: d.items,
    field: d.field,
    min,
    limit,
    tag,
  };

  return {
    id: `gen:${template.language}:${template.family}:${difficulty}:${seed}`,
    language: template.language,
    title: template.title(ctx),
    difficulty,
    category: template.category === ('functional' as string) ? 'syntax' : template.category,
    indentStyle: getIndent(template.language),
    code: template.build(ctx),
    license: 'original',
    constructIds: template.constructIds,
    generatorFamily: template.family,
  };
}
