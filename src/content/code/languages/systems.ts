import type { CodeExercise } from '../types.ts';

export const C_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'c-beg-01',
    language: 'c',
    title: 'Clamp integer',
    difficulty: 'beginner',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `int clamp_int(int value, int low, int high) {
    if (value < low) {
        return low;
    }
    if (value > high) {
        return high;
    }
    return value;
}`,
  },
  {
    id: 'c-beg-02',
    language: 'c',
    title: 'Array sum',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `int sum_array(const int *items, int count) {
    int total = 0;
    for (int i = 0; i < count; i++) {
        total += items[i];
    }
    return total;
}`,
  },
  {
    id: 'c-beg-03',
    language: 'c',
    title: 'Swap pointers',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `void swap_ints(int *a, int *b) {
    int temp = *a;
    *a = *b;
    *b = temp;
}`,
  },
  {
    id: 'c-int-01',
    language: 'c',
    title: 'String length loop',
    difficulty: 'intermediate',
    category: 'utility',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `#include <stddef.h>

size_t str_len(const char *text) {
    const char *cursor = text;
    while (*cursor != '\\0') {
        cursor++;
    }
    return (size_t)(cursor - text);
}`,
  },
  {
    id: 'c-int-02',
    language: 'c',
    title: 'Point struct distance',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `typedef struct {
    double x;
    double y;
} Point;

double dist_squared(Point a, Point b) {
    double dx = a.x - b.x;
    double dy = a.y - b.y;
    return dx * dx + dy * dy;
}`,
  },
  {
    id: 'c-int-03',
    language: 'c',
    title: 'Reverse buffer in place',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `void reverse_bytes(char *buf, int len) {
    int left = 0;
    int right = len - 1;
    while (left < right) {
        char ch = buf[left];
        buf[left++] = buf[right];
        buf[right--] = ch;
    }
}`,
  },
  {
    id: 'c-adv-01',
    language: 'c',
    title: 'Binary search',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `int binary_search(const int *arr, int len, int target) {
    int lo = 0;
    int hi = len - 1;
    while (lo <= hi) {
        int mid = lo + (hi - lo) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) {
            lo = mid + 1;
        } else {
            hi = mid - 1;
        }
    }
    return -1;
}`,
  },
  {
    id: 'c-adv-02',
    language: 'c',
    title: 'Checked file read',
    difficulty: 'advanced',
    category: 'error-handling',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `#include <stdio.h>

int count_newlines(const char *path) {
    FILE *fp = fopen(path, "r");
    if (!fp) return -1;
    int lines = 0;
    int ch;
    while ((ch = fgetc(fp)) != EOF) {
        if (ch == '\\n') lines++;
    }
    fclose(fp);
    return lines;
}`,
  },
  {
    id: 'c-adv-03',
    language: 'c',
    title: 'Ring buffer push',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `#include <stdbool.h>
#include <stddef.h>

typedef struct {
    int *data;
    size_t head, tail, cap;
} Ring;

bool ring_push(Ring *r, int val) {
    size_t next = (r->head + 1) % r->cap;
    if (next == r->tail) return false;
    r->data[r->head] = val;
    r->head = next;
    return true;
}`,
  },
];

export const CPP_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'cpp-beg-01',
    language: 'cpp',
    title: 'Vector average',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `#include <vector>

double average(const std::vector<double>& values) {
    if (values.empty()) return 0.0;
    double sum = 0.0;
    for (double v : values) {
        sum += v;
    }
    return sum / values.size();
}`,
  },
  {
    id: 'cpp-beg-02',
    language: 'cpp',
    title: 'Greeting formatter',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `#include <string>

std::string greet(const std::string& name) {
    if (name.empty()) {
        return "Hello, guest.";
    }
    return "Hello, " + name + "!";
}`,
  },
  {
    id: 'cpp-beg-03',
    language: 'cpp',
    title: 'Counter struct',
    difficulty: 'beginner',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `struct Counter {
    int value = 0;

    void increment() { value += 1; }
    void reset() { value = 0; }
};`,
  },
  {
    id: 'cpp-int-01',
    language: 'cpp',
    title: 'Generic clamp template',
    difficulty: 'intermediate',
    category: 'syntax',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `template <typename T>
T clamp_value(const T& val, const T& lo, const T& hi) {
    if (val < lo) return lo;
    if (val > hi) return hi;
    return val;
}`,
  },
  {
    id: 'cpp-int-02',
    language: 'cpp',
    title: 'Word frequency map',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `#include <string>
#include <unordered_map>
#include <vector>

auto count_words(const std::vector<std::string>& words) {
    std::unordered_map<std::string, int> counts;
    for (const auto& word : words) {
        counts[word] += 1;
    }
    return counts;
}`,
  },
  {
    id: 'cpp-int-03',
    language: 'cpp',
    title: 'Optional find index',
    difficulty: 'intermediate',
    category: 'error-handling',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `#include <optional>
#include <vector>

std::optional<size_t> find_first(const std::vector<int>& nums, int target) {
    for (size_t i = 0; i < nums.size(); ++i) {
        if (nums[i] == target) return i;
    }
    return std::nullopt;
}`,
  },
  {
    id: 'cpp-adv-01',
    language: 'cpp',
    title: 'Filter with lambda',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `#include <algorithm>
#include <vector>

std::vector<int> keep_even(const std::vector<int>& input) {
    std::vector<int> out;
    std::copy_if(input.begin(), input.end(), std::back_inserter(out),
        [](int n) { return n % 2 == 0; });
    return out;
}`,
  },
  {
    id: 'cpp-adv-02',
    language: 'cpp',
    title: 'Scoped timer class',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `#include <chrono>

class Stopwatch {
    using Clock = std::chrono::steady_clock;
    Clock::time_point start_ = Clock::now();
public:
    double elapsed_ms() const {
        auto delta = Clock::now() - start_;
        return std::chrono::duration<double, std::milli>(delta).count();
    }
};`,
  },
  {
    id: 'cpp-adv-03',
    language: 'cpp',
    title: 'Unique pointer factory',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `#include <memory>
#include <string>

struct Node {
    std::string label;
    std::unique_ptr<Node> next;
};

std::unique_ptr<Node> make_node(std::string label) {
    return std::make_unique<Node>(Node{std::move(label), nullptr});
}`,
  },
];

export const RUST_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'rust-beg-01',
    language: 'rust',
    title: 'Even check',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fn is_even(n: i32) -> bool {
    n % 2 == 0
}

fn describe(n: i32) -> &'static str {
    if is_even(n) { "even" } else { "odd" }
}`,
  },
  {
    id: 'rust-beg-02',
    language: 'rust',
    title: 'Sum slice',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fn sum_slice(values: &[i64]) -> i64 {
    let mut total = 0;
    for value in values {
        total += value;
    }
    total
}`,
  },
  {
    id: 'rust-beg-03',
    language: 'rust',
    title: 'Config struct',
    difficulty: 'beginner',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `struct Config {
    port: u16,
    verbose: bool,
}

impl Config {
    fn local() -> Self {
        Self { port: 8080, verbose: false }
    }
}`,
  },
  {
    id: 'rust-int-01',
    language: 'rust',
    title: 'Parse port safely',
    difficulty: 'intermediate',
    category: 'error-handling',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fn parse_port(raw: &str) -> Result<u16, String> {
    let port: u16 = raw
        .trim()
        .parse()
        .map_err(|_| format!("invalid port: {raw}"))?;
    if port == 0 {
        return Err("port must be non-zero".into());
    }
    Ok(port)
}`,
  },
  {
    id: 'rust-int-02',
    language: 'rust',
    title: 'Word counts',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `use std::collections::HashMap;

fn word_counts(text: &str) -> HashMap<&str, usize> {
    let mut counts = HashMap::new();
    for word in text.split_whitespace() {
        *counts.entry(word).or_insert(0) += 1;
    }
    counts
}`,
  },
  {
    id: 'rust-int-03',
    language: 'rust',
    title: 'Status enum match',
    difficulty: 'intermediate',
    category: 'control-flow',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `enum Status {
    Idle,
    Running(u8),
    Done,
}

fn label(status: &Status) -> &'static str {
    match status {
        Status::Idle => "idle",
        Status::Running(p) if *p >= 100 => "finishing",
        Status::Running(_) => "running",
        Status::Done => "done",
    }
}`,
  },
  {
    id: 'rust-adv-01',
    language: 'rust',
    title: 'Generic deduplicate',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `use std::collections::HashSet;
use std::hash::Hash;

fn unique_ordered<T: Eq + Hash + Clone>(items: &[T]) -> Vec<T> {
    let mut seen = HashSet::new();
    items
        .iter()
        .filter(|item| seen.insert((*item).clone()))
        .cloned()
        .collect()
}`,
  },
  {
    id: 'rust-adv-02',
    language: 'rust',
    title: 'Trait implementation',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `trait Summary {
    fn headline(&self) -> String;
}

struct Note {
    title: String,
    words: usize,
}

impl Summary for Note {
    fn headline(&self) -> String {
        format!("{} ({} words)", self.title, self.words)
    }
}`,
  },
  {
    id: 'rust-adv-03',
    language: 'rust',
    title: 'Pairwise window diffs',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-4',
    license: 'original',
    code: `fn deltas(samples: &[f64]) -> Vec<f64> {
    samples
        .windows(2)
        .map(|pair| pair[1] - pair[0])
        .collect()
}

fn max_delta(samples: &[f64]) -> Option<f64> {
    deltas(samples).into_iter().reduce(f64::max)
}`,
  },
];

export const GO_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'go-beg-01',
    language: 'go',
    title: 'Clamp integer',
    difficulty: 'beginner',
    category: 'control-flow',
    indentStyle: 'tabs',
    license: 'original',
    code: `func clamp(n, low, high int) int {
\tif n < low {
\t\treturn low
\t}
\tif n > high {
\t\treturn high
\t}
\treturn n
}`,
  },
  {
    id: 'go-beg-02',
    language: 'go',
    title: 'Sum slice',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'tabs',
    license: 'original',
    code: `func sum(nums []int) int {
\ttotal := 0
\tfor _, n := range nums {
\t\ttotal += n
\t}
\treturn total
}`,
  },
  {
    id: 'go-beg-03',
    language: 'go',
    title: 'Greeting helper',
    difficulty: 'beginner',
    category: 'functions',
    indentStyle: 'tabs',
    license: 'original',
    code: `func greet(name string) string {
\tif name == "" {
\t\treturn "Hello, world"
\t}
\treturn "Hello, " + name
}`,
  },
  {
    id: 'go-int-01',
    language: 'go',
    title: 'Safe division',
    difficulty: 'intermediate',
    category: 'error-handling',
    indentStyle: 'tabs',
    license: 'original',
    code: `import "errors"

func divide(a, b float64) (float64, error) {
\tif b == 0 {
\t\treturn 0, errors.New("division by zero")
\t}
\treturn a / b, nil
}`,
  },
  {
    id: 'go-int-02',
    language: 'go',
    title: 'Frequency counter',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'tabs',
    license: 'original',
    code: `func frequencies(items []string) map[string]int {
\tcounts := make(map[string]int, len(items))
\tfor _, item := range items {
\t\tcounts[item]++
\t}
\treturn counts
}`,
  },
  {
    id: 'go-int-03',
    language: 'go',
    title: 'Struct method receiver',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'tabs',
    license: 'original',
    code: `type Point struct {
\tX float64
\tY float64
}

func (p *Point) Shift(dx, dy float64) {
\tp.X += dx
\tp.Y += dy
}`,
  },
  {
    id: 'go-adv-01',
    language: 'go',
    title: 'Generic filter',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'tabs',
    license: 'original',
    code: `func filter[T any](items []T, keep func(T) bool) []T {
\tout := make([]T, 0, len(items))
\tfor _, item := range items {
\t\tif keep(item) {
\t\t\tout = append(out, item)
\t\t}
\t}
\treturn out
}`,
  },
  {
    id: 'go-adv-02',
    language: 'go',
    title: 'Worker channel sum',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'tabs',
    license: 'original',
    code: `func sumAsync(nums []int) int {
\tmid := len(nums) / 2
\tch := make(chan int, 2)
\tfor _, part := range [][]int{nums[:mid], nums[mid:]} {
\t\tgo func(s []int) {
\t\t\tacc := 0
\t\t\tfor _, v := range s {
\t\t\t\tacc += v
\t\t\t}
\t\t\tch <- acc
\t\t}(part)
\t}
\treturn <-ch + <-ch
}`,
  },
  {
    id: 'go-adv-03',
    language: 'go',
    title: 'JSON response struct',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'tabs',
    license: 'original',
    code: `type Status struct {
\tOK      bool   \`json:"ok"\`
\tMessage string \`json:"message,omitempty"\`
}

func newError(msg string) Status {
\treturn Status{OK: false, Message: msg}
}`,
  },
];
