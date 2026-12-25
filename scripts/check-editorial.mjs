import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const ROOT = process.cwd();
const EM_DASH = '\u2014';

const IGNORED_DIRS = new Set([
  '.git',
  'node_modules',
  'dist',
  'coverage',
  'playwright-report',
  'test-results',
  'blob-report',
  'artifacts',
  'scratch',
]);

const IGNORED_FILES = new Set(['package-lock.json']);

// Narrowly scoped exceptions for intentional Unicode correctness fixtures or legal text.
const ALLOWED_FILES = new Set(['tests/unit/core/text.test.ts']);

const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.js',
  '.mjs',
  '.cjs',
  '.svelte',
  '.css',
  '.html',
  '.md',
  '.json',
  '.yml',
  '.yaml',
  '.txt',
  '.xml',
  '.svg',
  '.webmanifest',
]);

function walk(dir, results = []) {
  for (const entry of readdirSync(dir)) {
    if (IGNORED_DIRS.has(entry) || IGNORED_FILES.has(entry)) continue;
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      walk(full, results);
    } else {
      const dot = entry.lastIndexOf('.');
      if (dot !== -1 && TEXT_EXTENSIONS.has(entry.slice(dot))) {
        results.push(full);
      }
    }
  }
  return results;
}

const violations = [];

for (const file of walk(resolve(ROOT))) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  if (ALLOWED_FILES.has(rel)) continue;
  const content = readFileSync(file, 'utf8');
  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    if (lines[i].includes(EM_DASH)) {
      violations.push(`${rel}:${i + 1}: ${lines[i].trim()}`);
    }
  }
}

if (violations.length > 0) {
  console.error('Prohibited em dash (U+2014) found in project-authored content:');
  for (const line of violations) {
    console.error(`  ${line}`);
  }
  process.exit(1);
}

console.warn('Editorial check passed: no prohibited em dashes found.');
