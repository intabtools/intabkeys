import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const CORE_DIR = resolve(process.cwd(), 'src/core');

function listTsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      out.push(...listTsFiles(full));
    } else if (full.endsWith('.ts')) {
      out.push(full);
    }
  }
  return out;
}

describe('src/core architecture boundaries', () => {
  it('contains no Svelte, DOM, storage, or UI-layer dependencies', () => {
    const files = listTsFiles(CORE_DIR);
    expect(files.length).toBeGreaterThan(0);

    const forbiddenPatterns = [
      /from\s+['"]svelte/,
      /from\s+['"]@lucide/,
      /from\s+['"].*(?:platform|features|app|shared)\//,
      /\b(?:window|document|localStorage|sessionStorage|indexedDB|navigator|HTMLElement|KeyboardEvent)\b/,
      /\bperformance\.now\s*\(/,
    ];

    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      for (const pattern of forbiddenPatterns) {
        expect(pattern.test(content), `${file} matched forbidden pattern ${pattern}`).toBe(false);
      }
    }
  });
});
