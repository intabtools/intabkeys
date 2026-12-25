import type { CodeExercise } from '../types.ts';

export const JAVA_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'java-beg-01',
    language: 'java',
    title: 'Clamp integer',
    difficulty: 'beginner',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `public static int clamp(int value, int min, int max) {
    if (value < min) return min;
    if (value > max) return max;
    return value;
}`,
  },
  {
    id: 'java-beg-02',
    language: 'java',
    title: 'Sum array',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `public static int sum(int[] numbers) {
    int total = 0;
    for (int n : numbers) {
        total += n;
    }
    return total;
}`,
  },
  {
    id: 'java-beg-03',
    language: 'java',
    title: 'Blank check',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `public static String fallback(String value, String other) {
    if (value == null || value.isBlank()) {
        return other;
    }
    return value.trim();
}`,
  },
  {
    id: 'java-int-01',
    language: 'java',
    title: 'Record type',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `public record Score(int wpm, double accuracy) {
    public boolean isPassing() {
        return accuracy >= 95.0 && wpm > 0;
    }
}`,
  },
  {
    id: 'java-int-02',
    language: 'java',
    title: 'Word frequency map',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `Map<String, Integer> counts = new HashMap<>();
for (String word : words) {
    counts.merge(word.toLowerCase(), 1, Integer::sum);
}
return counts;`,
  },
  {
    id: 'java-int-03',
    language: 'java',
    title: 'Safe parse integer',
    difficulty: 'intermediate',
    category: 'error-handling',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `public static int parseOrDefault(String raw, int fallback) {
    try {
        return Integer.parseInt(raw.trim());
    } catch (NumberFormatException ex) {
        return fallback;
    }
}`,
  },
  {
    id: 'java-adv-01',
    language: 'java',
    title: 'Stream filter pipeline',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `public static List<String> topTags(List<String> tags, int limit) {
    return tags.stream()
        .map(String::trim)
        .filter(tag -> !tag.isEmpty())
        .distinct()
        .sorted()
        .limit(limit)
        .toList();
}`,
  },
  {
    id: 'java-adv-02',
    language: 'java',
    title: 'Generic pair class',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `public final class Pair<A, B> {
    private final A first;
    private final B second;

    public Pair(A first, B second) {
        this.first = first;
        this.second = second;
    }

    public A first() { return first; }
    public B second() { return second; }
}`,
  },
  {
    id: 'java-adv-03',
    language: 'java',
    title: 'Switch expression',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `public static int daysInQuarter(int quarter) {
    return switch (quarter) {
        case 1 -> 90;
        case 2 -> 91;
        case 3, 4 -> 92;
        default -> throw new IllegalArgumentException("Invalid quarter");
    };
}`,
  },
];

export const CSHARP_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'cs-beg-01',
    language: 'csharp',
    title: 'Clamp integer',
    difficulty: 'beginner',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `static int Clamp(int value, int min, int max)
{
    if (value < min) return min;
    if (value > max) return max;
    return value;
}`,
  },
  {
    id: 'cs-beg-02',
    language: 'csharp',
    title: 'Format score string',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `static string FormatScore(double wpm, double accuracy)
{
    return $"{wpm:F0} WPM ({accuracy:F1}%)";
}`,
  },
  {
    id: 'cs-beg-03',
    language: 'csharp',
    title: 'Sum positive items',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `static int SumPositive(int[] items)
{
    int sum = 0;
    foreach (int item in items)
    {
        if (item > 0) sum += item;
    }
    return sum;
}`,
  },
  {
    id: 'cs-int-01',
    language: 'csharp',
    title: 'Record definition',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `public sealed record Session(string Language, int Wpm, double Accuracy)
{
    public bool IsAccurate => Accuracy >= 95.0;
}`,
  },
  {
    id: 'cs-int-02',
    language: 'csharp',
    title: 'Dictionary tally',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `var counts = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
foreach (var word in words)
{
    counts[word] = counts.GetValueOrDefault(word) + 1;
}`,
  },
  {
    id: 'cs-int-03',
    language: 'csharp',
    title: 'TryParse helper',
    difficulty: 'intermediate',
    category: 'error-handling',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `static int ParseOrFallback(string? input, int fallback = 0)
{
    return int.TryParse(input, out int result) ? result : fallback;
}`,
  },
  {
    id: 'cs-adv-01',
    language: 'csharp',
    title: 'LINQ aggregation',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `static List<string> CleanKeywords(IEnumerable<string> input)
{
    return input
        .Select(s => s.Trim())
        .Where(s => !string.IsNullOrEmpty(s))
        .Distinct(StringComparer.OrdinalIgnoreCase)
        .OrderBy(s => s)
        .ToList();
}`,
  },
  {
    id: 'cs-adv-02',
    language: 'csharp',
    title: 'Pattern switch expression',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `static string RateAccuracy(double accuracy) => accuracy switch
{
    >= 99.0 => "excellent",
    >= 95.0 => "strong",
    >= 90.0 => "steady",
    _ => "practice",
};`,
  },
  {
    id: 'cs-adv-03',
    language: 'csharp',
    title: 'Async task helper',
    difficulty: 'advanced',
    category: 'error-handling',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `static async Task<string?> ReadSafelyAsync(string path, CancellationToken ct)
{
    try
    {
        return await File.ReadAllTextAsync(path, ct);
    }
    catch (IOException)
    {
        return null;
    }
}`,
  },
];

export const KOTLIN_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'kt-beg-01',
    language: 'kotlin',
    title: 'Clamp helper',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fun clamp(value: Int, low: Int, high: Int): Int {
    return value.coerceIn(low, high)
}`,
  },
  {
    id: 'kt-beg-02',
    language: 'kotlin',
    title: 'Positive sum',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fun sumPositive(nums: List<Int>): Int {
    return nums.filter { it > 0 }.sum()
}`,
  },
  {
    id: 'kt-beg-03',
    language: 'kotlin',
    title: 'Nullable greeting',
    difficulty: 'beginner',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fun greet(name: String?): String {
    val clean = name?.trim().orEmpty()
    return if (clean.isEmpty()) "Hello!" else "Hello, $clean!"
}`,
  },
  {
    id: 'kt-int-01',
    language: 'kotlin',
    title: 'Data class record',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `data class PracticeResult(
    val language: String,
    val wpm: Int,
    val accuracy: Double,
) {
    val isValid: Boolean
        get() = wpm >= 0 && accuracy in 0.0..100.0
}`,
  },
  {
    id: 'kt-int-02',
    language: 'kotlin',
    title: 'Word grouping',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fun wordCounts(text: String): Map<String, Int> {
    return text.lowercase()
        .split(Regex("\\\\s+"))
        .filter { it.isNotEmpty() }
        .groupingBy { it }
        .eachCount()
}`,
  },
  {
    id: 'kt-int-03',
    language: 'kotlin',
    title: 'When expression',
    difficulty: 'intermediate',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fun speedLabel(wpm: Int): String = when {
    wpm >= 100 -> "fast"
    wpm >= 60 -> "fluent"
    wpm >= 35 -> "steady"
    else -> "building"
}`,
  },
  {
    id: 'kt-adv-01',
    language: 'kotlin',
    title: 'Sealed UI state',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `sealed interface LoadState<out T> {
    data object Loading : LoadState<Nothing>
    data class Ready<T>(val data: T) : LoadState<T>
    data class Failed(val message: String) : LoadState<Nothing>
}`,
  },
  {
    id: 'kt-adv-02',
    language: 'kotlin',
    title: 'RunCatching parse',
    difficulty: 'advanced',
    category: 'error-handling',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fun parsePort(raw: String): Result<Int> = runCatching {
    val port = raw.trim().toInt()
    require(port in 1..65535) { "Port out of range" }
    port
}`,
  },
  {
    id: 'kt-adv-03',
    language: 'kotlin',
    title: 'Extension chunking',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fun <T> List<T>.uniqueOrdered(): List<T> {
    val seen = LinkedHashSet<T>()
    for (item in this) {
        seen.add(item)
    }
    return seen.toList()
}`,
  },
];

export const SWIFT_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'sw-beg-01',
    language: 'swift',
    title: 'Clamp value',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `func clamp(_ value: Int, min lower: Int, max upper: Int) -> Int {
    if value < lower { return lower }
    if value > upper { return upper }
    return value
}`,
  },
  {
    id: 'sw-beg-02',
    language: 'swift',
    title: 'Filter positives',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `func sumPositive(_ numbers: [Int]) -> Int {
    numbers.filter { $0 > 0 }.reduce(0, +)
}`,
  },
  {
    id: 'sw-beg-03',
    language: 'swift',
    title: 'Optional greeting',
    difficulty: 'beginner',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `func greet(_ name: String?) -> String {
    guard let name, !name.isEmpty else {
        return "Hello!"
    }
    return "Hello, \\(name)!"
}`,
  },
  {
    id: 'sw-int-01',
    language: 'swift',
    title: 'Codable struct',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `struct ResultSummary: Codable, Equatable {
    let language: String
    let wpm: Int
    let accuracy: Double

    var passed: Bool { accuracy >= 95.0 }
}`,
  },
  {
    id: 'sw-int-02',
    language: 'swift',
    title: 'Frequency dictionary',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `func frequencies(_ words: [String]) -> [String: Int] {
    var counts: [String: Int] = [:]
    for word in words {
        counts[word.lowercased(), default: 0] += 1
    }
    return counts
}`,
  },
  {
    id: 'sw-int-03',
    language: 'swift',
    title: 'Switch status label',
    difficulty: 'intermediate',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `enum Status {
    case idle, active, completed
}

func title(for status: Status) -> String {
    switch status {
    case .idle: "Ready"
    case .active: "Typing"
    case .completed: "Done"
    }
}`,
  },
  {
    id: 'sw-adv-01',
    language: 'swift',
    title: 'Throwing port parser',
    difficulty: 'advanced',
    category: 'error-handling',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `enum ParseError: Error {
    case invalidNumber
    case outOfRange
}

func parsePort(_ raw: String) throws -> Int {
    guard let port = Int(raw) else { throw ParseError.invalidNumber }
    guard (1...65535).contains(port) else { throw ParseError.outOfRange }
    return port
}`,
  },
  {
    id: 'sw-adv-02',
    language: 'swift',
    title: 'Generic deduplicate',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `func uniqueOrdered<T: Hashable>(_ items: [T]) -> [T] {
    var seen = Set<T>()
    return items.filter { seen.insert($0).inserted }
}`,
  },
  {
    id: 'sw-adv-03',
    language: 'swift',
    title: 'Protocol extension',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `protocol Describable {
    var label: String { get }
}

extension Describable {
    var upperLabel: String { label.uppercased() }
}`,
  },
];
