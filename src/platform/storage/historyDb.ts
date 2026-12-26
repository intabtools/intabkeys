import { getWeakCharacters, type SessionSnapshot } from '../../core/index.ts';
import { readPreferences } from './preferences.ts';

export interface WeakCharSummary {
  readonly char: string;
  readonly attempts: number;
  readonly errors: number;
  readonly errorRate: number;
}

/**
 * Privacy-safe session summary stored locally in IndexedDB only after explicit opt-in.
 * Raw keystroke logs, custom text, and custom code are never stored.
 */
export interface HistoryRecord {
  readonly id: string;
  readonly completedAt: number;
  readonly mode: 'text' | 'code';
  readonly language: string;
  readonly category: string;
  readonly format: string;
  readonly difficulty: string;
  readonly pbKey: string;
  readonly personalBestEligible: boolean;
  readonly wpm: number;
  readonly rawWpm: number;
  readonly cpm: number;
  readonly accuracy: number;
  readonly consistency: number | null;
  readonly symbolAccuracy: number | null;
  readonly activeElapsedMs: number;
  readonly correctChars: number;
  readonly incorrectChars: number;
  readonly correctedErrors: number;
  readonly extraChars: number;
  readonly assistedChars: number;
  readonly wasPaused: boolean;
  readonly wasAutoPaused: boolean;
  readonly weakChars: readonly WeakCharSummary[];
  readonly constructIds?: readonly string[];
}

export const HISTORY_DB_NAME = 'intabkeys-history';
export const HISTORY_DB_VERSION = 2;
export const HISTORY_STORE_NAME = 'sessions';

function makeRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sess-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function buildHistoryRecord(
  snapshot: SessionSnapshot,
  extra?: { readonly constructIds?: readonly string[] }
): HistoryRecord {
  const weak =
    snapshot.config.category === 'custom' ||
    snapshot.config.category === 'weak-keys' ||
    snapshot.config.format === 'zen'
      ? []
      : getWeakCharacters(snapshot.charStats, 1)
          .slice(0, 8)
          .map((entry) => ({
            char: entry.char,
            attempts: entry.attempts,
            errors: entry.errors,
            errorRate: entry.errorRate,
          }));

  const record: HistoryRecord = {
    id: makeRecordId(),
    completedAt: Date.now(),
    mode: snapshot.config.mode,
    language: snapshot.config.language,
    category: snapshot.config.category,
    format: snapshot.config.format,
    difficulty: snapshot.config.difficulty,
    pbKey: snapshot.personalBestKey,
    personalBestEligible: snapshot.personalBestEligible,
    wpm: snapshot.metrics.wpm,
    rawWpm: snapshot.metrics.rawWpm,
    cpm: snapshot.metrics.cpm,
    accuracy: snapshot.metrics.accuracy,
    consistency: snapshot.metrics.consistency,
    symbolAccuracy: snapshot.metrics.symbolAccuracy,
    activeElapsedMs: snapshot.metrics.activeElapsedMs,
    correctChars: snapshot.metrics.counters.correctChars,
    incorrectChars: snapshot.metrics.counters.incorrectChars,
    correctedErrors: snapshot.metrics.counters.correctedErrors,
    extraChars: snapshot.metrics.counters.extraChars,
    assistedChars: snapshot.metrics.counters.assistedChars,
    wasPaused: snapshot.wasPaused,
    wasAutoPaused: snapshot.wasAutoPaused,
    weakChars: weak,
    ...(extra?.constructIds && extra.constructIds.length > 0
      ? { constructIds: [...extra.constructIds] }
      : {}),
  };

  return record;
}

function openHistoryDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    try {
      let blocked = false;
      const request = indexedDB.open(HISTORY_DB_NAME, HISTORY_DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        const store = db.objectStoreNames.contains(HISTORY_STORE_NAME)
          ? request.transaction!.objectStore(HISTORY_STORE_NAME)
          : db.createObjectStore(HISTORY_STORE_NAME, { keyPath: 'id' });
        if (store.keyPath !== 'id') {
          request.transaction?.abort();
          return;
        }
        for (const key of ['completedAt', 'mode', 'language', 'pbKey']) {
          if (!store.indexNames.contains(key)) store.createIndex(key, key);
        }
        // v2 indexes existing v1 rows in place, in the upgrade transaction.
        if (!store.indexNames.contains('languageTime'))
          store.createIndex('languageTime', ['language', 'completedAt']);
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        if (blocked) db.close();
        else resolve(db);
      };
      request.onerror = () => resolve(null);
      request.onblocked = () => {
        blocked = true;
        resolve(null);
      };
    } catch {
      resolve(null);
    }
  });
}

// Resolve only after commit. A synchronous error while queuing writes must roll back earlier requests.
async function transaction<T>(
  mode: IDBTransactionMode,
  work: (store: IDBObjectStore, setResult: (value: T) => void) => void
): Promise<T | null> {
  const db = await openHistoryDb();
  if (!db) return null;
  try {
    return await new Promise<T | null>((resolve) => {
      const tx = db.transaction(HISTORY_STORE_NAME, mode);
      let result: T | null = null;
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => resolve(null);
      try {
        work(tx.objectStore(HISTORY_STORE_NAME), (value) => {
          result = value;
        });
      } catch {
        tx.abort();
      }
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export function addHistoryRecord(record: HistoryRecord) {
  return transaction<boolean>('readwrite', (store, done) => {
    if (!readPreferences().historyEnabled) {
      done(true);
      return;
    }
    store.add(record);
    done(true);
  });
}

export function getAllHistoryRecords() {
  return transaction<HistoryRecord[]>('readonly', (store, done) => {
    const request = store.getAll();
    request.onsuccess = () =>
      done(
        request.result.sort((a: HistoryRecord, b: HistoryRecord) => b.completedAt - a.completedAt)
      );
  });
}

export function deleteHistoryRecord(id: string) {
  return transaction<boolean>('readwrite', (store, done) => {
    store.delete(id);
    done(true);
  });
}

export function clearAllHistory() {
  return transaction<boolean>('readwrite', (store, done) => {
    store.clear();
    done(true);
  });
}

export function mergeHistory(records: readonly HistoryRecord[]) {
  return transaction<number>('readwrite', (store, done) => {
    if (!readPreferences().historyEnabled) return;
    let added = 0;
    done(0);
    for (const row of records) {
      const lookup = store.getKey(row.id);
      lookup.onsuccess = () => {
        if (lookup.result !== undefined) return;
        try {
          store.add(row);
          done(++added);
        } catch {
          store.transaction.abort();
        }
      };
    }
  });
}
