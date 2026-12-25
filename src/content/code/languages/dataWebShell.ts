import type { CodeExercise } from '../types.ts';

export const SQL_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'sql-beg-01',
    language: 'sql',
    title: 'Basic filter query',
    difficulty: 'beginner',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `SELECT id, title, difficulty
FROM exercises
WHERE language = 'python'
ORDER BY title ASC;`,
  },
  {
    id: 'sql-beg-02',
    language: 'sql',
    title: 'Insert row',
    difficulty: 'beginner',
    category: 'syntax',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `INSERT INTO tags (name, active)
VALUES ('algorithms', TRUE);`,
  },
  {
    id: 'sql-beg-03',
    language: 'sql',
    title: 'Aggregate count',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `SELECT language, COUNT(*) AS total
FROM exercises
GROUP BY language
ORDER BY total DESC;`,
  },
  {
    id: 'sql-int-01',
    language: 'sql',
    title: 'Inner join summary',
    difficulty: 'intermediate',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `SELECT l.name, COUNT(e.id) AS exercise_count
FROM languages l
INNER JOIN exercises e ON e.language_id = l.id
GROUP BY l.name
HAVING COUNT(e.id) >= 5;`,
  },
  {
    id: 'sql-int-02',
    language: 'sql',
    title: 'Create indexed table',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `CREATE TABLE sessions (
  id INTEGER PRIMARY KEY,
  language TEXT NOT NULL,
  wpm REAL NOT NULL CHECK (wpm >= 0),
  accuracy REAL NOT NULL CHECK (accuracy BETWEEN 0 AND 100),
  created_at TEXT NOT NULL
);`,
  },
  {
    id: 'sql-int-03',
    language: 'sql',
    title: 'Case classification',
    difficulty: 'intermediate',
    category: 'control-flow',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `SELECT
  id,
  CASE
    WHEN accuracy >= 98 THEN 'high'
    WHEN accuracy >= 93 THEN 'medium'
    ELSE 'low'
  END AS grade
FROM sessions;`,
  },
  {
    id: 'sql-adv-01',
    language: 'sql',
    title: 'Window ranking query',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `WITH ranked AS (
  SELECT
    language,
    wpm,
    ROW_NUMBER() OVER (PARTITION BY language ORDER BY wpm DESC) AS rn
  FROM sessions
)
SELECT language, wpm
FROM ranked
WHERE rn <= 3;`,
  },
  {
    id: 'sql-adv-02',
    language: 'sql',
    title: 'Conditional upsert',
    difficulty: 'advanced',
    category: 'error-handling',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `INSERT INTO preferences (key, value)
VALUES ('theme', 'dark')
ON CONFLICT (key)
DO UPDATE SET value = EXCLUDED.value;`,
  },
  {
    id: 'sql-adv-03',
    language: 'sql',
    title: 'Running average window',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `SELECT
  created_at,
  wpm,
  ROUND(AVG(wpm) OVER (
    ORDER BY created_at
    ROWS BETWEEN 4 PRECEDING AND CURRENT ROW
  ), 1) AS moving_avg
FROM sessions;`,
  },
];

export const BASH_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'sh-beg-01',
    language: 'bash',
    title: 'Greeting script',
    difficulty: 'beginner',
    category: 'variables',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `#!/usr/bin/env bash
name="\${1:-world}"
echo "Hello, \${name}!"`,
  },
  {
    id: 'sh-beg-02',
    language: 'bash',
    title: 'Check file exists',
    difficulty: 'beginner',
    category: 'control-flow',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `if [ -f "README.md" ]; then
  wc -l README.md
else
  echo "README.md not found"
fi`,
  },
  {
    id: 'sh-beg-03',
    language: 'bash',
    title: 'Loop over arguments',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `for file in *.txt; do
  [ -e "$file" ] || continue
  printf "%s\\n" "$file"
done`,
  },
  {
    id: 'sh-int-01',
    language: 'bash',
    title: 'Strict mode header',
    difficulty: 'intermediate',
    category: 'error-handling',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `#!/usr/bin/env bash
set -euo pipefail

out_dir="\${1:?missing output directory}"
mkdir -p "$out_dir"
echo "Ready: $out_dir"`,
  },
  {
    id: 'sh-int-02',
    language: 'bash',
    title: 'Case subcommand dispatch',
    difficulty: 'intermediate',
    category: 'control-flow',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `case "\${1:-help}" in
  build) npm run build ;;
  test) npm test ;;
  lint) npm run lint ;;
  *) echo "Usage: $0 {build|test|lint}" >&2; exit 1 ;;
esac`,
  },
  {
    id: 'sh-int-03',
    language: 'bash',
    title: 'Read lines safely',
    difficulty: 'intermediate',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `count=0
while IFS= read -r line; do
  if [ -n "$line" ]; then
    count=$((count + 1))
  fi
done < "$input_file"
echo "Non-empty lines: $count"`,
  },
  {
    id: 'sh-adv-01',
    language: 'bash',
    title: 'Temporary dir with trap',
    difficulty: 'advanced',
    category: 'error-handling',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `#!/usr/bin/env bash
set -euo pipefail

tmp_dir="$(mktemp -d)"
cleanup() {
  rm -rf "$tmp_dir"
}
trap cleanup EXIT

printf "ok\\n" > "$tmp_dir/status.txt"
cat "$tmp_dir/status.txt"`,
  },
  {
    id: 'sh-adv-02',
    language: 'bash',
    title: 'Pipeline log summary',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `grep -E "ERROR|WARN" app.log \\
  | awk '{print $2}' \\
  | sort \\
  | uniq -c \\
  | sort -nr \\
  | head -n 10`,
  },
  {
    id: 'sh-adv-03',
    language: 'bash',
    title: 'Backup archive function',
    difficulty: 'advanced',
    category: 'functions',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `archive_dir() {
  local src="$1"
  local stamp
  stamp="$(date +%Y%m%d)"
  tar -czf "backup-\${stamp}.tar.gz" -C "$src" .
}`,
  },
];

export const HTML_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'html-beg-01',
    language: 'html',
    title: 'Simple article header',
    difficulty: 'beginner',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `<article>
  <h1>Local Notes</h1>
  <p>Write freely in your browser with no account required.</p>
</article>`,
  },
  {
    id: 'html-beg-02',
    language: 'html',
    title: 'Navigation list',
    difficulty: 'beginner',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `<nav aria-label="Main navigation">
  <ul>
    <li><a href="/">Home</a></li>
    <li><a href="/about">About</a></li>
    <li><a href="/privacy">Privacy</a></li>
  </ul>
</nav>`,
  },
  {
    id: 'html-beg-03',
    language: 'html',
    title: 'Action button group',
    difficulty: 'beginner',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `<div class="actions">
  <button type="button" class="primary">Start</button>
  <button type="button">Reset</button>
</div>`,
  },
  {
    id: 'html-int-01',
    language: 'html',
    title: 'Accessible search form',
    difficulty: 'intermediate',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `<form role="search" action="/find">
  <label for="query">Search exercises</label>
  <input id="query" name="q" type="search" placeholder="Type a language" />
  <button type="submit">Search</button>
</form>`,
  },
  {
    id: 'html-int-02',
    language: 'html',
    title: 'Data summary table',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `<table>
  <thead>
    <tr>
      <th scope="col">Metric</th>
      <th scope="col">Value</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Speed</td>
      <td>82 WPM</td>
    </tr>
    <tr>
      <td>Accuracy</td>
      <td>97.4%</td>
    </tr>
  </tbody>
</table>`,
  },
  {
    id: 'html-int-03',
    language: 'html',
    title: 'Disclosure element',
    difficulty: 'intermediate',
    category: 'syntax',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `<details>
  <summary>Keyboard shortcuts</summary>
  <p>Press <kbd>Esc</kbd> to restart the active session.</p>
</details>`,
  },
  {
    id: 'html-adv-01',
    language: 'html',
    title: 'Minimal HTML document',
    difficulty: 'advanced',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Practice</title>
  </head>
  <body>
    <main id="app"></main>
  </body>
</html>`,
  },
  {
    id: 'html-adv-02',
    language: 'html',
    title: 'Dialog markup',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `<dialog id="settings" aria-labelledby="settings-title">
  <header>
    <h2 id="settings-title">Preferences</h2>
    <button type="button" aria-label="Close">Close</button>
  </header>
  <p>Changes are stored locally on this device.</p>
</dialog>`,
  },
  {
    id: 'html-adv-03',
    language: 'html',
    title: 'Figure with caption',
    difficulty: 'advanced',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `<figure>
  <pre><code>const sum = (a, b) =&gt; a + b;</code></pre>
  <figcaption>Arrow function syntax in JavaScript.</figcaption>
</figure>`,
  },
];

export const CSS_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'css-beg-01',
    language: 'css',
    title: 'Flex center layout',
    difficulty: 'beginner',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `.center-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
}`,
  },
  {
    id: 'css-beg-02',
    language: 'css',
    title: 'Focus ring utility',
    difficulty: 'beginner',
    category: 'syntax',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `:focus-visible {
  outline: 2px solid var(--focus-ring);
  outline-offset: 2px;
}`,
  },
  {
    id: 'css-beg-03',
    language: 'css',
    title: 'Surface container',
    difficulty: 'beginner',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `.panel {
  padding: 1.5rem;
  border-radius: 12px;
  background-color: var(--surface);
  color: var(--text);
}`,
  },
  {
    id: 'css-int-01',
    language: 'css',
    title: 'Responsive card grid',
    difficulty: 'intermediate',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
  gap: 1rem;
}`,
  },
  {
    id: 'css-int-02',
    language: 'css',
    title: 'Custom properties block',
    difficulty: 'intermediate',
    category: 'variables',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `:root {
  --brand: #087f75;
  --accent: #99e4d7;
  --radius-sm: 8px;
  --duration-fast: 140ms;
}`,
  },
  {
    id: 'css-int-03',
    language: 'css',
    title: 'Reduced motion rule',
    difficulty: 'intermediate',
    category: 'control-flow',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `@media (prefers-reduced-motion: reduce) {
  .caret,
  .segment-thumb {
    animation: none;
    transition: none;
  }
}`,
  },
  {
    id: 'css-adv-01',
    language: 'css',
    title: 'Sticky glass header',
    difficulty: 'advanced',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `.app-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background-color: var(--header-glass);
  border-bottom: 1px solid var(--border);
  backdrop-filter: blur(10px) saturate(1.15);
}`,
  },
  {
    id: 'css-adv-02',
    language: 'css',
    title: 'Fluid clamp typography',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `.stage-text {
  font-family: var(--font-mono);
  font-size: clamp(1rem, 1.4vw, 1.25rem);
  line-height: 1.65;
  font-variant-numeric: tabular-nums;
}`,
  },
  {
    id: 'css-adv-03',
    language: 'css',
    title: 'Button interaction states',
    difficulty: 'advanced',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `.btn-primary {
  background-color: var(--button);
  color: var(--button-text);
  transition: background-color 140ms ease, transform 80ms ease;
}

.btn-primary:hover {
  background-color: var(--accent-hover);
}

.btn-primary:active {
  transform: scale(0.985);
}`,
  },
];

export const JSON_EXERCISES: readonly CodeExercise[] = [
  {
    id: 'json-beg-01',
    language: 'json',
    title: 'Basic config object',
    difficulty: 'beginner',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `{
  "name": "intabkeys",
  "version": "0.1.0",
  "private": true
}`,
  },
  {
    id: 'json-beg-02',
    language: 'json',
    title: 'Theme tokens',
    difficulty: 'beginner',
    category: 'variables',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `{
  "brand": "#087F75",
  "accent": "#99E4D7",
  "fontSize": 18
}`,
  },
  {
    id: 'json-beg-03',
    language: 'json',
    title: 'Preset list',
    difficulty: 'beginner',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `{
  "durations": [15, 30, 60, 120],
  "default": 30
}`,
  },
  {
    id: 'json-int-01',
    language: 'json',
    title: 'Package scripts',
    difficulty: 'intermediate',
    category: 'utility',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `{
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "lint": "eslint .",
    "test": "vitest run"
  }
}`,
  },
  {
    id: 'json-int-02',
    language: 'json',
    title: 'Web manifest snippet',
    difficulty: 'intermediate',
    category: 'markup',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `{
  "name": "InTab Keys",
  "display": "standalone",
  "start_url": "/",
  "icons": [
    {
      "src": "/icons/favicon.svg",
      "sizes": "any",
      "type": "image/svg+xml"
    }
  ]
}`,
  },
  {
    id: 'json-int-03',
    language: 'json',
    title: 'Session summary object',
    difficulty: 'intermediate',
    category: 'types',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `{
  "mode": "code",
  "language": "rust",
  "metrics": {
    "wpm": 68.4,
    "accuracy": 97.2,
    "errors": 2
  }
}`,
  },
  {
    id: 'json-adv-01',
    language: 'json',
    title: 'TypeScript compiler options',
    difficulty: 'advanced',
    category: 'syntax',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true
  },
  "include": ["src", "tests"]
}`,
  },
  {
    id: 'json-adv-02',
    language: 'json',
    title: 'Nested exercise catalog',
    difficulty: 'advanced',
    category: 'collections',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `{
  "schemaVersion": 1,
  "items": [
    {
      "id": "py-beg-01",
      "difficulty": "beginner",
      "tags": ["functions", "control-flow"]
    },
    {
      "id": "rs-int-01",
      "difficulty": "intermediate",
      "tags": ["result", "parsing"]
    }
  ]
}`,
  },
  {
    id: 'json-adv-03',
    language: 'json',
    title: 'Local backup envelope',
    difficulty: 'advanced',
    category: 'types',
    indentStyle: 'spaces-2',
    license: 'original',
    code: `{
  "app": "intabkeys",
  "version": 1,
  "preferences": {
    "tabBehavior": "spaces-2",
    "autoIndent": false,
    "reducedMotion": false
  },
  "history": []
}`,
  },
];
