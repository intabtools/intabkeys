import type { CodeDifficulty } from '../../core/index.ts';
import { createSeededRng } from '../selection.ts';
import { buildIdiomExercise, getIdiomTemplatesForLanguage } from './idioms.ts';
import type { CodeExercise, CodeIndentStyle, CodeLanguageId } from './types.ts';

export const GENERATOR_VERSION = 3;

export type GeneratorFamily =
  'numeric-reducer' | 'data-record' | 'lookup-counter' | 'validation-guard' | 'symbol-drill';

export interface GeneratorRequest {
  readonly language: CodeLanguageId;
  readonly difficulty: CodeDifficulty;
  readonly family?: GeneratorFamily;
  readonly constructId?: string | null;
  readonly preferIdioms?: boolean;
  readonly seed: number;
}

const DOMAIN_ITEMS = [
  { mod: 'metrics', item: 'sample', items: 'samples', field: 'value', limit: 'ceiling' },
  { mod: 'latency', item: 'reading', items: 'readings', field: 'ms', limit: 'budget' },
  { mod: 'catalog', item: 'entry', items: 'entries', field: 'weight', limit: 'cap' },
  { mod: 'billing', item: 'charge', items: 'charges', field: 'amount', limit: 'threshold' },
  { mod: 'storage', item: 'block', items: 'blocks', field: 'bytes', limit: 'quota' },
  { mod: 'signals', item: 'frame', items: 'frames', field: 'level', limit: 'floor' },
  { mod: 'session', item: 'event', items: 'events', field: 'score', limit: 'maxScore' },
  { mod: 'network', item: 'packet', items: 'packets', field: 'size', limit: 'mtu' },
  { mod: 'runtime', item: 'worker', items: 'workers', field: 'load', limit: 'maxLoad' },
  { mod: 'finance', item: 'ledger', items: 'ledgers', field: 'balance', limit: 'reserve' },
  { mod: 'sensors', item: 'pulse', items: 'pulses', field: 'rate', limit: 'upper' },
  { mod: 'buffers', item: 'chunk', items: 'chunks', field: 'len', limit: 'capacity' },
  { mod: 'indexer', item: 'token', items: 'tokens', field: 'offset', limit: 'endPos' },
  { mod: 'routing', item: 'hop', items: 'hops', field: 'cost', limit: 'maxCost' },
  { mod: 'reports', item: 'bucket', items: 'buckets', field: 'total', limit: 'target' },
  { mod: 'batches', item: 'slice', items: 'slices', field: 'span', limit: 'stride' },
  { mod: 'quality', item: 'audit', items: 'audits', field: 'points', limit: 'minimum' },
  { mod: 'archive', item: 'record', items: 'records', field: 'age', limit: 'ttl' },
] as const;

const OPERATORS = [
  { op: '+', name: 'sum', neutral: '0', cmp: '>' },
  { op: '*', name: 'product', neutral: '1', cmp: '>=' },
  { op: '-', name: 'delta', neutral: '0', cmp: '<' },
] as const;

const STATUS_TAGS = ['ok', 'warn', 'err', 'cfg', 'v1', 'idle', 'sync', 'done', 'skip'] as const;

function pick<T>(items: readonly T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)] as T;
}

function capFirst(value: string): string {
  return value.length > 0 ? `${value[0]?.toUpperCase()}${value.slice(1)}` : value;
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

function buildNumericReducer(
  language: CodeLanguageId,
  difficulty: CodeDifficulty,
  seed: number,
  rng: () => number
): CodeExercise {
  const indentStyle = getIndent(language);
  const d = pick(DOMAIN_ITEMS, rng);
  const op = pick(OPERATORS, rng);
  const minVal = 1 + Math.floor(rng() * 55);
  const cap = minVal + 20 + Math.floor(rng() * 190);
  const tag = pick(STATUS_TAGS, rng);

  let code: string;
  switch (language) {
    case 'python':
      code =
        difficulty === 'beginner'
          ? `def ${op.name}_${d.items}(${d.items}):\n    acc = ${op.neutral}\n    for ${d.item} in ${d.items}:\n        if ${d.item} ${op.cmp} ${minVal}:\n            acc ${op.op}= ${d.item}\n    return acc`
          : `def summarize_${d.items}(${d.items}: list[int], ${d.limit}: int = ${cap}) -> dict[str, int]:\n    # Filter ${d.mod} entries inside [${minVal}, ${d.limit}].\n    kept = [v for v in ${d.items} if ${minVal} <= v <= ${d.limit}]\n    if not kept:\n        return {"count": 0, "total": 0, "max": 0}\n    acc = ${op.neutral}\n    best = kept[0]\n    for val in kept:\n        acc ${op.op}= val\n        if val > best:\n            best = val\n    return {"count": len(kept), "total": acc, "max": best}`;
      break;
    case 'go':
      code = `func summarize${capFirst(d.items)}(${d.items} []int) (int, int) {\n\tacc := ${op.neutral}\n\tcount := 0\n\tfor _, v := range ${d.items} {\n\t\tif v >= ${minVal} && v <= ${cap} {\n\t\t\tacc ${op.op}= v\n\t\t\tcount++\n\t\t}\n\t}\n\treturn acc, count\n}`;
      break;
    case 'rust':
      code = `fn summarize_${d.items}(${d.items}: &[i64]) -> (i64, usize) {\n    let mut acc: i64 = ${op.neutral};\n    let mut count: usize = 0;\n    for &v in ${d.items} {\n        if v >= ${minVal} && v <= ${cap} {\n            acc ${op.op}= v;\n            count += 1;\n        }\n    }\n    (acc, count)\n}`;
      break;
    case 'javascript':
      code = `function summarize${capFirst(d.items)}(${d.items}, ${d.limit} = ${cap}) {\n  const kept = ${d.items}.filter((v) => v >= ${minVal} && v <= ${d.limit});\n  let acc = ${op.neutral};\n  for (const v of kept) {\n    acc ${op.op}= v;\n  }\n  return { tag: '${tag}', count: kept.length, total: acc };\n}`;
      break;
    case 'typescript':
      code = `interface ${capFirst(d.mod)}Stats {\n  readonly count: number;\n  readonly total: number;\n}\n\nfunction summarize${capFirst(d.items)}(${d.items}: readonly number[], ${d.limit} = ${cap}): ${capFirst(d.mod)}Stats {\n  const kept = ${d.items}.filter((v) => v >= ${minVal} && v <= ${d.limit});\n  const total = kept.reduce((acc, v) => acc ${op.op} v, ${op.neutral});\n  return { count: kept.length, total };\n}`;
      break;
    case 'java':
      code = `public static int ${op.name}${capFirst(d.items)}(int[] ${d.items}) {\n    int acc = ${op.neutral};\n    for (int v : ${d.items}) {\n        if (v >= ${minVal} && v <= ${cap}) {\n            acc ${op.op}= v;\n        }\n    }\n    return acc;\n}`;
      break;
    case 'csharp':
      code = `static (int Count, int Total) Summarize${capFirst(d.items)}(int[] ${d.items})\n{\n    int acc = ${op.neutral};\n    int count = 0;\n    foreach (int v in ${d.items})\n    {\n        if (v >= ${minVal} && v <= ${cap})\n        {\n            acc ${op.op}= v;\n            count++;\n        }\n    }\n    return (count, acc);\n}`;
      break;
    case 'kotlin':
      code = `fun summarize${capFirst(d.items)}(${d.items}: List<Int>, ${d.limit}: Int = ${cap}): Pair<Int, Int> {\n    val kept = ${d.items}.filter { it in ${minVal}..${d.limit} }\n    val total = kept.fold(${op.neutral}) { acc, v -> acc ${op.op} v }\n    return kept.size to total\n}`;
      break;
    case 'swift':
      code = `func summarize${capFirst(d.items)}(_ ${d.items}: [Int], limit: Int = ${cap}) -> (count: Int, total: Int) {\n    let kept = ${d.items}.filter { $0 >= ${minVal} && $0 <= limit }\n    let total = kept.reduce(${op.neutral}) { $0 ${op.op} $1 }\n    return (kept.count, total)\n}`;
      break;
    case 'sql':
      code = `SELECT\n  '${tag}' AS batch,\n  COUNT(*) AS kept_count,\n  SUM(${d.field}) AS total_${d.field},\n  MAX(${d.field}) AS peak_${d.field}\nFROM ${d.items}\nWHERE ${d.field} BETWEEN ${minVal} AND ${cap}\nGROUP BY batch\nORDER BY total_${d.field} DESC;`;
      break;
    case 'bash':
      code = `sum=${op.neutral}\ncount=0\nfor v in "$@"; do\n  if (( v >= ${minVal} && v <= ${cap} )); then\n    sum=$((sum ${op.op} v))\n    count=$((count + 1))\n  fi\ndone\necho "${d.mod}[${tag}]: count=$count total=$sum"`;
      break;
    case 'html':
      code = `<article class="${d.item}-card" data-tag="${tag}">\n  <header>\n    <h3>${capFirst(d.mod)} ${op.name}</h3>\n    <span>Range ${minVal}..${cap}</span>\n  </header>\n  <p>Metric: <strong>${d.field}</strong></p>\n</article>`;
      break;
    case 'css':
      code = `.${d.mod}-${op.name}[data-state="${tag}"] {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(${minVal}px, 1fr));\n  gap: 0.75rem;\n  max-width: ${cap}px;\n  padding: 1rem;\n}`;
      break;
    case 'json':
      code = `{\n  "domain": "${d.mod}",\n  "operation": "${op.name}",\n  "tag": "${tag}",\n  "window": { "min": ${minVal}, "max": ${cap} }\n}`;
      break;
    case 'php':
      code = `<?php\n\nfunction summarize_${d.items}(array $${d.items}, int $cap = ${cap}): array\n{\n    $acc = ${op.neutral};\n    $count = 0;\n    foreach ($${d.items} as $v) {\n        if ($v >= ${minVal} && $v <= $cap) {\n            $acc ${op.op}= $v;\n            $count++;\n        }\n    }\n    return ['tag' => '${tag}', 'count' => $count, 'total' => $acc];\n}`;
      break;
    case 'ruby':
      code = `def summarize_${d.items}(${d.items}, limit: ${cap})\n  kept = ${d.items}.select { |v| v >= ${minVal} && v <= limit }\n  total = kept.reduce(${op.neutral}) { |acc, v| acc ${op.op} v }\n  { tag: '${tag}', count: kept.size, total: total }\nend`;
      break;
    default:
      code = `int summarize_${d.items}(const int *${d.items}, int n) {\n    int acc = ${op.neutral};\n    for (int i = 0; i < n; i++) {\n        int v = ${d.items}[i];\n        if (v >= ${minVal} && v <= ${cap}) {\n            acc ${op.op}= v;\n        }\n    }\n    return acc;\n}`;
      break;
  }

  return {
    id: `gen:${language}:numeric-reducer:${difficulty}:${seed}`,
    language,
    title: `${d.mod} ${op.name}`,
    difficulty,
    category: 'collections',
    indentStyle,
    license: 'original',
    code,
  };
}

function buildDataRecord(
  language: CodeLanguageId,
  difficulty: CodeDifficulty,
  seed: number,
  rng: () => number
): CodeExercise {
  const indentStyle = getIndent(language);
  const d = pick(DOMAIN_ITEMS, rng);
  const cap = 40 + Math.floor(rng() * 460);
  const minVal = Math.floor(rng() * 15);
  const tag = pick(STATUS_TAGS, rng);
  const TypeName = `${capFirst(d.item)}${capFirst(tag)}Record`;

  let code: string;
  switch (language) {
    case 'python':
      code = `from dataclasses import dataclass\n\n@dataclass(frozen=True)\nclass ${TypeName}:\n    label: str\n    ${d.field}: int\n    ${d.limit}: int = ${cap}\n\n    def within_limit(self) -> bool:\n        return ${minVal} <= self.${d.field} <= self.${d.limit}`;
      break;
    case 'typescript':
      code = `interface ${TypeName} {\n  readonly label: string;\n  readonly ${d.field}: number;\n  readonly ${d.limit}: number;\n}\n\nfunction isValid${TypeName}(entry: ${TypeName}): boolean {\n  return entry.${d.field} >= ${minVal} && entry.${d.field} <= entry.${d.limit};\n}`;
      break;
    case 'rust':
      code = `struct ${TypeName} {\n    label: String,\n    ${d.field}: i64,\n    ${d.limit}: i64,\n}\n\nimpl ${TypeName} {\n    fn within_limit(&self) -> bool {\n        self.${d.field} >= ${minVal} && self.${d.field} <= self.${d.limit}\n    }\n}`;
      break;
    case 'go':
      code = `type ${TypeName} struct {\n\tLabel string\n\tValue int\n\tLimit int\n}\n\nfunc (r ${TypeName}) WithinLimit() bool {\n\treturn r.Value >= ${minVal} && r.Value <= r.Limit\n}`;
      break;
    case 'java':
      code = `public record ${TypeName}(String label, int ${d.field}, int ${d.limit}) {\n    public boolean withinLimit() {\n        return ${d.field} >= ${minVal} && ${d.field} <= ${d.limit};\n    }\n}`;
      break;
    case 'csharp':
      code = `public sealed record ${TypeName}(string Label, int Value, int Limit = ${cap})\n{\n    public bool WithinLimit => Value >= ${minVal} && Value <= Limit;\n}`;
      break;
    case 'kotlin':
      code = `data class ${TypeName}(\n    val label: String,\n    val ${d.field}: Int,\n    val ${d.limit}: Int = ${cap},\n) {\n    val withinLimit: Boolean\n        get() = ${d.field} in ${minVal}..${d.limit}\n}`;
      break;
    case 'swift':
      code = `struct ${TypeName}: Equatable {\n    let label: String\n    let ${d.field}: Int\n    let ${d.limit}: Int\n\n    var withinLimit: Bool {\n        ${d.field} >= ${minVal} && ${d.field} <= ${d.limit}\n    }\n}`;
      break;
    case 'ruby':
      code = `class ${TypeName}\n  attr_reader :label, :${d.field}, :${d.limit}\n\n  def initialize(label, ${d.field}, ${d.limit}: ${cap})\n    @label = label\n    @${d.field} = ${d.field}\n    @${d.limit} = ${d.limit}\n  end\n\n  def within_limit?\n    @${d.field} >= ${minVal} && @${d.field} <= @${d.limit}\n  end\nend`;
      break;
    case 'php':
      code = `<?php\n\nfinal readonly class ${TypeName}\n{\n    public function __construct(\n        public string $label,\n        public int $${d.field},\n        public int $${d.limit} = ${cap},\n    ) {}\n\n    public function withinLimit(): bool\n    {\n        return $this->${d.field} >= ${minVal} && $this->${d.field} <= $this->${d.limit};\n    }\n}`;
      break;
    case 'c':
      code = `typedef struct {\n    const char *label;\n    int ${d.field};\n    int ${d.limit};\n} ${TypeName};\n\nint valid_${d.item}_${tag}(const ${TypeName} *r) {\n    return r->${d.field} >= ${minVal} && r->${d.field} <= r->${d.limit};\n}`;
      break;
    case 'cpp':
      code = `struct ${TypeName} {\n    std::string label;\n    int ${d.field} = 0;\n    int ${d.limit} = ${cap};\n\n    bool within_limit() const noexcept {\n        return ${d.field} >= ${minVal} && ${d.field} <= ${d.limit};\n    }\n};`;
      break;
    case 'sql':
      code = `CREATE TABLE ${d.items}_${tag} (\n  id INTEGER PRIMARY KEY,\n  label TEXT NOT NULL,\n  ${d.field} INTEGER NOT NULL CHECK (${d.field} >= ${minVal}),\n  ${d.limit} INTEGER NOT NULL DEFAULT ${cap}\n);`;
      break;
    case 'json':
      code = `{\n  "type": "${TypeName}",\n  "state": "${tag}",\n  "bounds": { "min": ${minVal}, "${d.limit}": ${cap} },\n  "${d.field}": ${Math.floor((minVal + cap) / 2)}\n}`;
      break;
    case 'html':
      code = `<form class="${d.item}-form" data-tag="${tag}">\n  <label for="${d.item}-label">Label</label>\n  <input id="${d.item}-label" name="label" type="text" required />\n  <input id="${d.item}-val" name="${d.field}" type="number" min="${minVal}" max="${cap}" />\n  <button type="submit">Save</button>\n</form>`;
      break;
    case 'css':
      code = `.${d.item}-${tag}-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: ${minVal + 4}px;\n  max-width: ${cap}px;\n}`;
      break;
    case 'bash':
      code = `validate_${d.item}_${tag}() {\n  local label="$1"\n  local val="$2"\n  if (( val < ${minVal} || val > ${cap} )); then\n    echo "out of range: $label" >&2\n    return 1\n  fi\n  echo "${tag}: $label=$val"\n}`;
      break;
    default:
      code = `class ${TypeName} {\n  constructor(label, ${d.field}, ${d.limit} = ${cap}) {\n    this.label = label;\n    this.${d.field} = ${d.field};\n    this.${d.limit} = ${d.limit};\n  }\n\n  withinLimit() {\n    return this.${d.field} >= ${minVal} && this.${d.field} <= this.${d.limit};\n  }\n}`;
      break;
  }

  return {
    id: `gen:${language}:data-record:${difficulty}:${seed}`,
    language,
    title: `${TypeName}`,
    difficulty,
    category: 'types',
    indentStyle,
    license: 'original',
    code,
  };
}

function buildLookupCounter(
  language: CodeLanguageId,
  difficulty: CodeDifficulty,
  seed: number,
  rng: () => number
): CodeExercise {
  const indentStyle = getIndent(language);
  const d = pick(DOMAIN_ITEMS, rng);
  const minCount = 1 + Math.floor(rng() * 5);
  const tag = pick(STATUS_TAGS, rng);
  const cap = 10 + Math.floor(rng() * 90);

  let code: string;
  switch (language) {
    case 'python':
      code = `def tally_${d.items}(items: list[str], min_count: int = ${minCount}) -> dict[str, int]:\n    counts: dict[str, int] = {}\n    for raw in items:\n        key = raw.strip().lower()\n        if key:\n            counts[key] = counts.get(key, 0) + 1\n    return {k: v for k, v in counts.items() if v >= min_count}`;
      break;
    case 'go':
      code = `func tally${capFirst(d.items)}(items []string) map[string]int {\n\tcounts := make(map[string]int, ${cap})\n\tfor _, key := range items {\n\t\tif len(key) >= ${minCount} {\n\t\t\tcounts[key]++\n\t\t}\n\t}\n\treturn counts\n}`;
      break;
    case 'rust':
      code = `use std::collections::HashMap;\n\nfn tally_${d.items}(items: &[&str]) -> HashMap<String, usize> {\n    let mut map = HashMap::with_capacity(${cap});\n    for raw in items {\n        let key = raw.trim().to_lowercase();\n        if key.len() >= ${minCount} {\n            *map.entry(key).or_insert(0) += 1;\n        }\n    }\n    map\n}`;
      break;
    case 'sql':
      code = `SELECT\n  LOWER(TRIM(label)) AS key_name,\n  COUNT(*) AS occurrences\nFROM ${d.items}\nWHERE status = '${tag}'\nGROUP BY key_name\nHAVING COUNT(*) >= ${minCount}\nORDER BY occurrences DESC\nLIMIT ${cap};`;
      break;
    case 'bash':
      code = `grep -F "${tag}" "${d.mod}.log" \\\n  | awk '{print $1}' \\\n  | sort \\\n  | uniq -c \\\n  | awk '$1 >= ${minCount} {print $2, $1}' \\\n  | head -n ${cap}`;
      break;
    case 'html':
      code = `<table data-module="${d.mod}" data-filter="${tag}">\n  <thead>\n    <tr><th>${capFirst(d.item)}</th><th>Count (min ${minCount})</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>${tag}</td><td>${cap}</td></tr>\n  </tbody>\n</table>`;
      break;
    case 'css':
      code = `.${d.item}-tally[data-tag="${tag}"] {\n  counter-reset: row ${minCount};\n  max-height: ${cap * 4}px;\n  overflow-y: auto;\n  border: 1px solid var(--border);\n}`;
      break;
    case 'json':
      code = `{\n  "tally": "${d.mod}",\n  "filter": "${tag}",\n  "minCount": ${minCount},\n  "limit": ${cap}\n}`;
      break;
    case 'c':
      code = `int count_matching_${d.items}(const int *arr, int n, int target) {\n    int found = 0;\n    for (int i = 0; i < n && i < ${cap}; i++) {\n        if (arr[i] == target) found++;\n    }\n    return found >= ${minCount} ? found : 0;\n}`;
      break;
    case 'cpp':
      code = `std::unordered_map<std::string, int> tally_${d.items}(const std::vector<std::string>& items) {\n    std::unordered_map<std::string, int> counts;\n    for (const auto& raw : items) {\n        if (raw.size() >= ${minCount} && counts.size() < ${cap}) {\n            counts[raw] += 1;\n        }\n    }\n    return counts;\n}`;
      break;
    case 'java':
      code = `Map<String, Integer> counts = new HashMap<>(${cap});\nfor (String raw : ${d.items}) {\n    String key = raw.trim().toLowerCase();\n    if (key.length() >= ${minCount}) {\n        counts.merge(key, 1, Integer::sum);\n    }\n}`;
      break;
    case 'csharp':
      code = `var counts = new Dictionary<string, int>(${cap});\nforeach (var raw in ${d.items})\n{\n    var key = raw.Trim().ToLowerInvariant();\n    if (key.Length >= ${minCount})\n        counts[key] = counts.GetValueOrDefault(key) + 1;\n}`;
      break;
    case 'kotlin':
      code = `fun tally${capFirst(d.items)}(items: List<String>): Map<String, Int> =\n    items.map { it.trim().lowercase() }\n        .filter { it.length >= ${minCount} }\n        .groupingBy { it }\n        .eachCount()\n        .filterValues { it <= ${cap} }`;
      break;
    case 'swift':
      code = `func tally${capFirst(d.items)}(_ items: [String]) -> [String: Int] {\n    var counts: [String: Int] = [:]\n    for raw in items where raw.count >= ${minCount} {\n        counts[raw.lowercased(), default: 0] += 1\n    }\n    return counts.filter { $0.value <= ${cap} }\n}`;
      break;
    case 'ruby':
      code = `def tally_${d.items}(items, min_count: ${minCount})\n  counts = Hash.new(0)\n  items.each { |raw| counts[raw.strip.downcase] += 1 }\n  counts.select { |_, total| total >= min_count && total <= ${cap} }\nend`;
      break;
    case 'php':
      code = `<?php\n\nfunction tally_${d.items}(array $items): array\n{\n    $counts = [];\n    foreach ($items as $raw) {\n        $key = strtolower(trim($raw));\n        if (strlen($key) >= ${minCount}) {\n            $counts[$key] = ($counts[$key] ?? 0) + 1;\n        }\n    }\n    return array_slice($counts, 0, ${cap}, true);\n}`;
      break;
    case 'typescript':
      code = `function tally${capFirst(d.items)}(items: readonly string[], minCount = ${minCount}): Map<string, number> {\n  const counts = new Map<string, number>();\n  for (const raw of items) {\n    const key = raw.trim().toLowerCase();\n    if (key.length > 0 && counts.size < ${cap}) {\n      counts.set(key, (counts.get(key) ?? 0) + 1);\n    }\n  }\n  return new Map([...counts].filter(([, n]) => n >= minCount));\n}`;
      break;
    default:
      code = `function tally${capFirst(d.items)}(items, minCount = ${minCount}) {\n  const counts = new Map();\n  for (const raw of items) {\n    const key = raw.trim().toLowerCase();\n    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);\n  }\n  return [...counts.entries()].filter(([, n]) => n >= minCount && n <= ${cap});\n}`;
      break;
  }

  return {
    id: `gen:${language}:lookup-counter:${difficulty}:${seed}`,
    language,
    title: `${d.mod} frequency tally`,
    difficulty,
    category: 'collections',
    indentStyle,
    license: 'original',
    code,
  };
}

function buildValidationGuard(
  language: CodeLanguageId,
  difficulty: CodeDifficulty,
  seed: number,
  rng: () => number
): CodeExercise {
  const indentStyle = getIndent(language);
  const d = pick(DOMAIN_ITEMS, rng);
  const minVal = 1 + Math.floor(rng() * 20);
  const maxVal = minVal + 30 + Math.floor(rng() * 250);
  const tag = pick(STATUS_TAGS, rng);

  let code: string;
  switch (language) {
    case 'python':
      code = `def validate_${d.item}(${d.field}: int, label: str) -> tuple[bool, str]:\n    if not label.strip():\n        return (False, "empty label")\n    if ${d.field} < ${minVal}:\n        return (False, f"below {${minVal}}")\n    if ${d.field} > ${maxVal}:\n        return (False, f"above {${maxVal}}")\n    return (True, "${tag}")`;
      break;
    case 'go':
      code = `func validate${capFirst(d.item)}(${d.field} int, label string) error {\n\tif label == "" {\n\t\treturn errors.New("empty ${d.item} label")\n\t}\n\tif ${d.field} < ${minVal} || ${d.field} > ${maxVal} {\n\t\treturn errors.New("${tag}: out of range")\n\t}\n\treturn nil\n}`;
      break;
    case 'rust':
      code = `fn validate_${d.item}(${d.field}: i32, label: &str) -> Result<&'static str, &'static str> {\n    if label.trim().is_empty() {\n        return Err("missing label");\n    }\n    if !(${minVal}..=${maxVal}).contains(&${d.field}) {\n        return Err("${d.mod} out of bounds");\n    }\n    Ok("${tag}")\n}`;
      break;
    case 'sql':
      code = `UPDATE ${d.items}\nSET status = CASE\n  WHEN ${d.field} < ${minVal} THEN 'err'\n  WHEN ${d.field} > ${maxVal} THEN 'warn'\n  ELSE '${tag}'\nEND\nWHERE ${d.field} IS NOT NULL;`;
      break;
    case 'bash':
      code = `check_${d.item}() {\n  local val="\${1:-}"\n  if [ -z "$val" ]; then\n    echo "missing ${d.item}" >&2; return 1\n  fi\n  if (( val < ${minVal} || val > ${maxVal} )); then\n    echo "${tag}: invalid $val" >&2; return 1\n  fi\n  echo "${tag}"\n}`;
      break;
    case 'html':
      code = `<fieldset class="guard-${d.item}">\n  <legend>${capFirst(d.mod)} validation (${tag})</legend>\n  <input type="number" name="${d.field}" min="${minVal}" max="${maxVal}" required />\n  <p role="alert">Enter a value from ${minVal} to ${maxVal}.</p>\n</fieldset>`;
      break;
    case 'css':
      code = `.${d.item}-input:invalid ~ .${d.item}-error {\n  display: block;\n  color: var(--danger);\n  font-size: 0.875rem;\n  margin-top: ${minVal}px;\n}`;
      break;
    case 'json':
      code = `{\n  "rule": "validate_${d.item}",\n  "status": "${tag}",\n  "min": ${minVal},\n  "max": ${maxVal},\n  "required": true\n}`;
      break;
    case 'c':
      code = `int validate_${d.item}(int ${d.field}, const char *label) {\n    if (!label || label[0] == '\\0') return -1;\n    if (${d.field} < ${minVal}) return -2;\n    if (${d.field} > ${maxVal}) return -3;\n    return 0;\n}`;
      break;
    case 'cpp':
      code = `std::optional<std::string> validate_${d.item}(int ${d.field}, std::string_view label) {\n    if (label.empty()) return "empty label";\n    if (${d.field} < ${minVal} || ${d.field} > ${maxVal}) return "${tag}: out of range";\n    return std::nullopt;\n}`;
      break;
    case 'java':
      code = `public static void require${capFirst(d.item)}(int ${d.field}, String label) {\n    if (label == null || label.isBlank()) throw new IllegalArgumentException("blank");\n    if (${d.field} < ${minVal} || ${d.field} > ${maxVal}) {\n        throw new IllegalArgumentException("${tag}: out of bounds");\n    }\n}`;
      break;
    case 'csharp':
      code = `static bool IsValid${capFirst(d.item)}(int ${d.field}, string? label)\n{\n    if (string.IsNullOrWhiteSpace(label)) return false;\n    return ${d.field} >= ${minVal} && ${d.field} <= ${maxVal};\n}`;
      break;
    case 'kotlin':
      code = `fun validate${capFirst(d.item)}(${d.field}: Int, label: String): Result<String> = runCatching {\n    require(label.isNotBlank()) { "blank label" }\n    require(${d.field} in ${minVal}..${maxVal}) { "out of range" }\n    "${tag}"\n}`;
      break;
    case 'swift':
      code = `func validate${capFirst(d.item)}(_ ${d.field}: Int, label: String) -> String? {\n    guard !label.isEmpty else { return "empty label" }\n    guard (${minVal}...${maxVal}).contains(${d.field}) else { return "${tag}" }\n    return nil\n}`;
      break;
    case 'ruby':
      code = `def validate_${d.item}(${d.field}, label)\n  return [false, 'blank'] if label.to_s.strip.empty?\n  return [false, 'range'] unless (${minVal}..${maxVal}).cover?(${d.field})\n\n  [true, '${tag}']\nend`;
      break;
    case 'php':
      code = `<?php\n\nfunction validate_${d.item}(int $${d.field}, string $label): bool\n{\n    if (trim($label) === '') return false;\n    return $${d.field} >= ${minVal} && $${d.field} <= ${maxVal};\n}`;
      break;
    case 'typescript':
      code = `type Validation = { ok: true; status: '${tag}' } | { ok: false; reason: string };\n\nfunction validate${capFirst(d.item)}(${d.field}: number, label: string): Validation {\n  if (!label.trim()) return { ok: false, reason: 'blank' };\n  if (${d.field} < ${minVal} || ${d.field} > ${maxVal}) return { ok: false, reason: 'range' };\n  return { ok: true, status: '${tag}' };\n}`;
      break;
    default:
      code = `function validate${capFirst(d.item)}(${d.field}, label) {\n  if (!label || !label.trim()) return { ok: false, reason: 'blank' };\n  if (${d.field} < ${minVal} || ${d.field} > ${maxVal}) return { ok: false, reason: 'range' };\n  return { ok: true, status: '${tag}' };\n}`;
      break;
  }

  return {
    id: `gen:${language}:validation-guard:${difficulty}:${seed}`,
    language,
    title: `Validate ${d.item}`,
    difficulty,
    category: 'error-handling',
    indentStyle,
    license: 'original',
    code,
  };
}

function buildSymbolDrill(
  language: CodeLanguageId,
  difficulty: CodeDifficulty,
  seed: number,
  rng: () => number
): CodeExercise {
  const indentStyle = getIndent(language);
  const d = pick(DOMAIN_ITEMS, rng);
  const minVal = 1 + Math.floor(rng() * 24);
  const maxVal = 60 + Math.floor(rng() * 240);
  const keyTag = pick(STATUS_TAGS, rng);

  let code: string;
  switch (language) {
    case 'python':
      code =
        difficulty === 'beginner'
          ? `def check_${d.item}(${d.field}: int, lo: int = ${minVal}, hi: int = ${maxVal}) -> str:\n    valid = (lo <= ${d.field} <= hi) and ((${d.field} ^ ~0) != 0)\n    return f"[${keyTag}] {${d.field}}" if valid else f"[err] {${d.field}}"`
          : `def normalize_${d.items}(raw: dict[str, int | str]) -> dict[str, str]:\n    out: dict[str, str] = {}\n    for key, val in raw.items():\n        tag = key.strip().lower().replace(" ", "_")\n        if isinstance(val, int) and (${minVal} <= val <= ${maxVal}):\n            out[tag] = f"{val ^ 0x0f:#x} ({val % 10})"\n        else:\n            out[tag] = f"invalid:{val!r}"\n    return out`;
      break;
    case 'go':
      code = `func check${capFirst(d.item)}(${d.field} int) (string, bool) {\n\tmask := (${d.field} & 0x0f) | (${minVal} ^ 1)\n\tok := ${d.field} >= ${minVal} && ${d.field} <= ${maxVal} && mask != 0\n\tif !ok {\n\t\treturn "[err]: out_of_range\\n", false\n\t}\n\treturn "[${keyTag}]: accepted\\n", true\n}`;
      break;
    case 'rust':
      code = `fn inspect_${d.item}(${d.field}: i32, flags: u8) -> Result<i32, &'static str> {\n    let enabled = (flags & 0b0010) != 0 || (flags ^ 0b0001) == 0;\n    if !enabled || ${d.field} < ${minVal} || ${d.field} > ${maxVal} {\n        return Err("range|flag mismatch");\n    }\n    Ok((${d.field} * 2 + 1) % ${maxVal})\n}`;
      break;
    case 'sql':
      code = `SELECT\n  id,\n  CASE\n    WHEN ${d.field} BETWEEN ${minVal} AND ${maxVal} THEN '${keyTag}'\n    WHEN ${d.field} IS NULL OR ${d.field} < 0 THEN 'err'\n    ELSE 'skip'\n  END AS status,\n  ROUND((${d.field} * 100.0) / ${maxVal}, 2) AS pct\nFROM ${d.items}\nWHERE status <> 'skip'\nORDER BY pct DESC, id ASC;`;
      break;
    case 'bash':
      code = `#!/usr/bin/env bash\nset -euo pipefail\n\nval="\${1:-${minVal}}"\nmax="\${2:-${maxVal}}"\nif [[ "$val" =~ ^[0-9]+$ ]] && (( val >= ${minVal} && val <= max )); then\n  printf "[${keyTag}] %s/%s\\n" "$val" "$max"\nelse\n  printf "[err] invalid='%s'\\n" "$val" >&2\n  exit 1\nfi`;
      break;
    case 'html':
      code = `<section class="panel" data-mode="${keyTag}" aria-label="${d.mod} summary">\n  <h2>${d.mod} &amp; limits</h2>\n  <p>Accepted range: <code>${minVal}..${maxVal}</code></p>\n  <button type="button" data-min="${minVal}" data-max="${maxVal}">Apply</button>\n</section>`;
      break;
    case 'css':
      code = `.${d.item}-badge[data-state="${keyTag}"] ~ .hint {\n  --hue: ${minVal + maxVal};\n  padding: 0.25rem 0.625rem;\n  border: 1px solid rgba(8, 127, 117, 0.35);\n  border-radius: calc(var(--radius-sm) - 2px);\n}`;
      break;
    case 'json':
      code = `{\n  "module": "${d.mod}",\n  "state": "${keyTag}",\n  "bounds": { "min": ${minVal}, "max": ${maxVal} },\n  "pattern": "^[a-z0-9_~\\\\-]+$",\n  "tags": ["${d.item}", "symbols"]\n}`;
      break;
    case 'c':
      code = `int check_${d.item}(int ${d.field}, unsigned int flags) {\n    int masked = (int)((flags & ~0x0fU) | (${minVal}U ^ 1U));\n    if (${d.field} < ${minVal} || ${d.field} > ${maxVal} || masked == 0) {\n        return -1;\n    }\n    return (${d.field} >= ${Math.floor((minVal + maxVal) / 2)}) ? ${maxVal} : ${minVal};\n}`;
      break;
    case 'cpp':
      code = `std::string check_${d.item}(int ${d.field}, unsigned flags) {\n    const bool ok = ${d.field} >= ${minVal} && ${d.field} <= ${maxVal} && ((flags & ~0x0fU) != 0 || (flags ^ 1U) == 0);\n    return ok ? "[${keyTag}] ok" : "[err] range";\n}`;
      break;
    case 'ruby':
      code = `def check_${d.item}(${d.field}, flags: 0b01)\n  ok = ${d.field} >= ${minVal} && ${d.field} <= ${maxVal} && ((flags ^ ~0) != 0)\n  ok ? "[${keyTag}] #{${d.field}}/#{${maxVal}}" : "[err] #{${d.field}}"\nend`;
      break;
    case 'php':
      code = `<?php\n\nfunction check_${d.item}(int $${d.field}, int $flags = 1): string\n{\n    $ok = $${d.field} >= ${minVal} && $${d.field} <= ${maxVal} && (($flags & ~0) !== 0);\n    return $ok ? "[${keyTag}] {$${d.field}}/${maxVal}" : "[err] {$${d.field}}";\n}`;
      break;
    case 'typescript':
      code = `function check${capFirst(d.item)}(${d.field}: number, flags = 0x03): string {\n  const ok = ${d.field} >= ${minVal} && ${d.field} <= ${maxVal} && ((flags & ~0x01) !== 0 || (flags ^ 0x02) === 0);\n  const tag = ok ? '${keyTag}' : 'err';\n  return \`[\${tag}] \${${d.field}}/\${${maxVal}}\`;\n}`;
      break;
    default:
      code = `function check_${d.item}(${d.field}, flags = 0x03) {\n  const ok = ${d.field} >= ${minVal} && ${d.field} <= ${maxVal} && ((flags & ~0x01) !== 0 || (flags ^ 0x02) === 0);\n  const tag = ok ? "${keyTag}" : "err";\n  return ok ? \`[\${tag}] \${${d.field}}/\${${maxVal}}\` : \`[\${tag}] invalid:\\n\${${d.field}}\`;\n}`;
      break;
  }

  return {
    id: `gen:${language}:symbol-drill:${difficulty}:${seed}`,
    language,
    title: `${d.mod} symbol check`,
    difficulty,
    category: 'syntax',
    indentStyle,
    license: 'original',
    code,
  };
}

export const GENERATOR_FAMILIES: readonly GeneratorFamily[] = [
  'numeric-reducer',
  'data-record',
  'lookup-counter',
  'validation-guard',
  'symbol-drill',
];

export function generateCodeExercise(request: GeneratorRequest): CodeExercise {
  const rng = createSeededRng(
    Math.imul(request.seed ^ 0x9e3779b9, 0x85ebca6b) ^ (GENERATOR_VERSION * 0x27d4eb2d)
  );

  // When a specific construct is requested or idioms are preferred, use language-specific families.
  if (request.constructId) {
    const matches = getIdiomTemplatesForLanguage(request.language, {
      constructId: request.constructId,
      difficulty: request.difficulty,
    });
    if (matches.length > 0) {
      return buildIdiomExercise(pick(matches, rng), request.difficulty, request.seed, rng);
    }
  }

  if (!request.family) {
    const idiomTemplates = getIdiomTemplatesForLanguage(request.language, {
      difficulty: request.difficulty,
    });
    const useIdiom = idiomTemplates.length > 0 && (request.preferIdioms || rng() < 0.5);
    if (useIdiom) {
      return buildIdiomExercise(pick(idiomTemplates, rng), request.difficulty, request.seed, rng);
    }
  }

  const family = request.family ?? pick(GENERATOR_FAMILIES, rng);

  switch (family) {
    case 'data-record':
      return buildDataRecord(request.language, request.difficulty, request.seed, rng);
    case 'lookup-counter':
      return buildLookupCounter(request.language, request.difficulty, request.seed, rng);
    case 'validation-guard':
      return buildValidationGuard(request.language, request.difficulty, request.seed, rng);
    case 'symbol-drill':
      return buildSymbolDrill(request.language, request.difficulty, request.seed, rng);
    case 'numeric-reducer':
      return buildNumericReducer(request.language, request.difficulty, request.seed, rng);
  }
}
