/**
 * Pure deterministic selection, fingerprinting, and repetition-prevention helpers
 * shared by Text and Code practice modes.
 */

export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  if (state === 0) state = 0x6d2b79f5;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fnv1a(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

/** Deterministic exact content fingerprint after LF normalization and outer trimming. */
export function exactFingerprint(text: string): string {
  const normalized = text.replace(/\r\n?/g, '\n').trim();
  return `ex:${normalized.length.toString(36)}:${fnv1a(normalized)}`;
}

const RESERVED_KEYWORDS: ReadonlySet<string> = new Set([
  'if',
  'else',
  'elif',
  'for',
  'while',
  'do',
  'switch',
  'case',
  'match',
  'when',
  'return',
  'break',
  'continue',
  'def',
  'fn',
  'func',
  'function',
  'class',
  'struct',
  'interface',
  'type',
  'enum',
  'trait',
  'impl',
  'record',
  'module',
  'let',
  'const',
  'var',
  'mut',
  'val',
  'try',
  'catch',
  'except',
  'finally',
  'throw',
  'raise',
  'rescue',
  'import',
  'export',
  'from',
  'use',
  'include',
  'public',
  'private',
  'static',
  'final',
  'async',
  'await',
  'yield',
  'select',
  'where',
  'group',
  'order',
  'join',
  'insert',
  'update',
  'create',
  'table',
  'true',
  'false',
  'null',
  'nil',
  'none',
  'void',
  'int',
  'float',
  'double',
  'bool',
  'string',
  'str',
]);

function normalizeStructuralTokens(code: string): string[] {
  const stripped = code
    .replace(/\r\n?/g, '\n')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\/\/[^\n]*/g, ' ')
    .replace(/#[^\n]*/g, ' ')
    .replace(/--[^\n]*/g, ' ')
    .replace(/"(?:\\.|[^"\\])*"/g, ' STR ')
    .replace(/'(?:\\.|[^'\\])*'/g, ' STR ')
    .replace(/`(?:\\.|[^`\\])*`/g, ' STR ')
    .replace(/\b\d+(?:\.\d+)?\b/g, ' NUM ');

  const rawTokens = stripped.match(/[A-Za-z_][A-Za-z0-9_]*|[^\sA-Za-z0-9_]+/g) ?? [];
  return rawTokens.map((tok) => {
    if (/^[A-Za-z_]/.test(tok)) {
      const lower = tok.toLowerCase();
      return RESERVED_KEYWORDS.has(lower) ? lower : 'ID';
    }
    return tok;
  });
}

/**
 * Computes a normalized structural fingerprint that ignores comments, string/number
 * literals, and user-chosen identifiers so variable-renamed copies match cleanly.
 */
export function structuralFingerprint(code: string): string {
  const tokens = normalizeStructuralTokens(code);
  return `st:${tokens.length.toString(36)}:${fnv1a(tokens.join(' '))}`;
}

/** Computes Jaccard similarity (0..1) over normalized structural token trigrams. */
export function structuralSimilarity(a: string, b: string): number {
  const tokensA = normalizeStructuralTokens(a);
  const tokensB = normalizeStructuralTokens(b);
  if (tokensA.length === 0 && tokensB.length === 0) return 1;
  if (tokensA.length < 3 || tokensB.length < 3) {
    return tokensA.join(' ') === tokensB.join(' ') ? 1 : 0;
  }

  const gramsA = new Set<string>();
  const gramsB = new Set<string>();
  for (let i = 0; i <= tokensA.length - 3; i += 1) {
    gramsA.add(`${tokensA[i]} ${tokensA[i + 1]} ${tokensA[i + 2]}`);
  }
  for (let i = 0; i <= tokensB.length - 3; i += 1) {
    gramsB.add(`${tokensB[i]} ${tokensB[i + 1]} ${tokensB[i + 2]}`);
  }

  let intersection = 0;
  for (const gram of gramsA) {
    if (gramsB.has(gram)) intersection += 1;
  }
  const union = gramsA.size + gramsB.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface SelectionEntry {
  readonly id: string;
  readonly exactHash: string;
  readonly structuralHash?: string;
  readonly family?: string;
}

export interface SelectionMemorySnapshot {
  readonly recentIds: readonly string[];
  readonly recentExact: readonly string[];
  readonly recentStructural: readonly string[];
  readonly recentFamilies: readonly string[];
  readonly familyCounts: Readonly<Record<string, number>>;
}

const DEFAULT_RECENT_KEY = 'intabkeys.recent';
const MAX_RECENT_IDS = 64;
const MAX_RECENT_HASHES = 64;
const MAX_RECENT_FAMILIES = 16;

function clampTail(list: string[], max: number): string[] {
  return list.length > max ? list.slice(list.length - max) : list;
}

/**
 * Bounded recent-content tracker preventing repeats within a session.
 * Defaults to in-memory storage only (privacy-first: nothing is persisted unless
 * the caller explicitly passes a storage adapter after user opt-in).
 * Stores only compact IDs and hashes (never user custom text or full snippets).
 */
export class SelectionMemory {
  private recentIds: string[] = [];
  private recentExact: string[] = [];
  private recentStructural: string[] = [];
  private recentFamilies: string[] = [];
  private familyCounts: Record<string, number> = {};
  private readonly storageKey: string;
  private readonly storage: Pick<Storage, 'getItem' | 'setItem'> | null;

  constructor(
    storageKey = DEFAULT_RECENT_KEY,
    storage: Pick<Storage, 'getItem' | 'setItem'> | null = null
  ) {
    this.storageKey = storageKey;
    this.storage = storage;
    this.hydrate();
  }

  private hydrate(): void {
    if (!this.storage) return;
    try {
      const raw = this.storage.getItem(this.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<SelectionMemorySnapshot>;
      if (Array.isArray(parsed.recentIds)) {
        this.recentIds = clampTail(
          parsed.recentIds.filter((v): v is string => typeof v === 'string'),
          MAX_RECENT_IDS
        );
      }
      if (Array.isArray(parsed.recentExact)) {
        this.recentExact = clampTail(
          parsed.recentExact.filter((v): v is string => typeof v === 'string'),
          MAX_RECENT_HASHES
        );
      }
      if (Array.isArray(parsed.recentStructural)) {
        this.recentStructural = clampTail(
          parsed.recentStructural.filter((v): v is string => typeof v === 'string'),
          MAX_RECENT_HASHES
        );
      }
      if (Array.isArray(parsed.recentFamilies)) {
        this.recentFamilies = clampTail(
          parsed.recentFamilies.filter((v): v is string => typeof v === 'string'),
          MAX_RECENT_FAMILIES
        );
      }
      if (parsed.familyCounts && typeof parsed.familyCounts === 'object') {
        const clean: Record<string, number> = {};
        for (const [k, v] of Object.entries(parsed.familyCounts)) {
          if (typeof v === 'number' && Number.isFinite(v) && v >= 0) {
            clean[k] = v;
          }
        }
        this.familyCounts = clean;
      }
    } catch {
      // Ignore unavailable or malformed local storage gracefully.
    }
  }

  private persist(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(this.storageKey, JSON.stringify(this.getSnapshot()));
    } catch {
      // Storage may be unavailable or full in restricted environments.
    }
  }

  getLastId(): string | null {
    return this.recentIds.length > 0 ? (this.recentIds[this.recentIds.length - 1] ?? null) : null;
  }

  hasId(id: string): boolean {
    return this.recentIds.includes(id);
  }

  hasExact(hash: string): boolean {
    return this.recentExact.includes(hash);
  }

  hasStructural(hash: string): boolean {
    return this.recentStructural.includes(hash);
  }

  getFamilyCount(family: string): number {
    return this.familyCounts[family] ?? 0;
  }

  isFamilyRecent(family: string, window = 4): boolean {
    const slice = this.recentFamilies.slice(Math.max(0, this.recentFamilies.length - window));
    return slice.includes(family);
  }

  record(entry: SelectionEntry): void {
    this.recentIds = clampTail(
      [...this.recentIds.filter((x) => x !== entry.id), entry.id],
      MAX_RECENT_IDS
    );
    this.recentExact = clampTail(
      [...this.recentExact.filter((x) => x !== entry.exactHash), entry.exactHash],
      MAX_RECENT_HASHES
    );
    if (entry.structuralHash) {
      this.recentStructural = clampTail(
        [...this.recentStructural.filter((x) => x !== entry.structuralHash), entry.structuralHash],
        MAX_RECENT_HASHES
      );
    }
    if (entry.family) {
      this.recentFamilies = clampTail([...this.recentFamilies, entry.family], MAX_RECENT_FAMILIES);
      this.familyCounts[entry.family] = (this.familyCounts[entry.family] ?? 0) + 1;
    }
    this.persist();
  }

  reset(): void {
    this.recentIds = [];
    this.recentExact = [];
    this.recentStructural = [];
    this.recentFamilies = [];
    this.familyCounts = {};
    this.persist();
  }

  getSnapshot(): SelectionMemorySnapshot {
    return {
      recentIds: [...this.recentIds],
      recentExact: [...this.recentExact],
      recentStructural: [...this.recentStructural],
      recentFamilies: [...this.recentFamilies],
      familyCounts: { ...this.familyCounts },
    };
  }
}

/** Deterministic Fisher-Yates shuffle returning a new array. */
export function shuffledCopy<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i] as T;
    copy[i] = copy[j] as T;
    copy[j] = tmp;
  }
  return copy;
}

export interface SelectableCandidate<T> {
  readonly item: T;
  readonly id: string;
  readonly text: string;
  readonly family?: string;
}

/**
 * Selects the best non-repeating item from a finite pool using shuffled sampling,
 * boundary avoidance, structural deduplication, and underrepresented-family preference.
 */
export function selectDiverseCandidate<T>(
  candidates: readonly SelectableCandidate<T>[],
  memory: SelectionMemory,
  seed: number,
  excludeId?: string | null
): SelectableCandidate<T> | null {
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0] ?? null;

  const rng = createSeededRng(seed);
  const shuffled = shuffledCopy(candidates, rng);
  const lastId = excludeId ?? memory.getLastId();

  // Score lower = better choice: unseen ID, unseen structural hash, less-used family.
  let best = shuffled[0] as SelectableCandidate<T>;
  let bestScore = Number.POSITIVE_INFINITY;

  for (const cand of shuffled) {
    const exact = exactFingerprint(cand.text);
    const struct = structuralFingerprint(cand.text);
    let score = 0;

    if (cand.id === lastId) score += 1000;
    if (memory.hasId(cand.id)) score += 100;
    if (memory.hasExact(exact)) score += 80;
    if (memory.hasStructural(struct)) score += 30;
    if (cand.family) {
      if (memory.isFamilyRecent(cand.family, 3)) score += 15;
      score += Math.min(10, memory.getFamilyCount(cand.family));
    }

    if (score < bestScore) {
      bestScore = score;
      best = cand;
    }
  }

  return best;
}
