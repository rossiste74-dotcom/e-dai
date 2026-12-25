import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';

export const DB_NAME = 'edai_db';
export const LEGACY_PREFIX = 'edai_';

const cache = new Map<string, string>();
let db: SQLiteDBConnection | null = null;
let initialized = false;
let isNativeSqlite = false;
let writeQueue: Promise<void> = Promise.resolve();

function generatePassphrase(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function enqueueWrite(task: () => Promise<void>): void {
  writeQueue = writeQueue.then(task).catch((err) => {
    console.error('[kvStore] SQLite write error:', err);
  });
}

export async function initKvStore(): Promise<void> {
  if (initialized) return;

  if (!Capacitor.isNativePlatform()) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(LEGACY_PREFIX)) {
          const val = localStorage.getItem(key);
          if (val !== null) cache.set(key, val);
        }
      }
    } catch (err) {
      console.warn('[kvStore] localStorage unavailable:', err);
    }
    initialized = true;
    return;
  }

  try {
    const sqlite = new SQLiteConnection(CapacitorSQLite);
    const { result: secretStored } = await sqlite.isSecretStored();
    if (!secretStored) {
      await sqlite.setEncryptionSecret(generatePassphrase());
    }

    const retCC = (await sqlite.checkConnectionsConsistency()).result;
    const isConn = (await sqlite.isConnection(DB_NAME, false)).result;

    if (retCC && isConn) {
      db = await sqlite.retrieveConnection(DB_NAME, false);
    } else {
      db = await sqlite.createConnection(DB_NAME, true, 'secret', 1, false);
    }

    await db.open();
    await db.execute(
      `CREATE TABLE IF NOT EXISTS kv (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,
    );

    const res = await db.query('SELECT key, value FROM kv;');
    const rows = res.values ?? [];
    for (const row of rows) {
      if (typeof row.key === 'string' && typeof row.value === 'string') {
        cache.set(row.key, row.value);
      }
    }

    // Migrate any leftover localStorage keys on first native launch
    if (cache.size === 0) {
      const legacyEntries: Array<[string, string]> = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(LEGACY_PREFIX)) {
          const v = localStorage.getItem(k);
          if (v !== null) legacyEntries.push([k, v]);
        }
      }
      if (legacyEntries.length > 0) {
        const now = new Date().toISOString();
        for (const [k, v] of legacyEntries) {
          cache.set(k, v);
          await db.run(
            'INSERT OR REPLACE INTO kv (key, value, updated_at) VALUES (?, ?, ?);',
            [k, v, now],
          );
          localStorage.removeItem(k);
        }
      }
    }

    isNativeSqlite = true;
    initialized = true;
  } catch (err) {
    console.error('[kvStore] Failed to initialize SQLite, falling back to memory/localStorage:', err);
    initialized = true;
  }
}

export const kvStore = {
  getItem(key: string): string | null {
    return cache.get(key) ?? null;
  },

  setItem(key: string, value: string): void {
    cache.set(key, value);
    if (isNativeSqlite && db) {
      const now = new Date().toISOString();
      const conn = db;
      enqueueWrite(async () => {
        await conn.run(
          'INSERT OR REPLACE INTO kv (key, value, updated_at) VALUES (?, ?, ?);',
          [key, value, now],
        );
      });
    } else {
      try {
        localStorage.setItem(key, value);
      } catch {
        // ignore quota errors in fallback
      }
    }
  },

  removeItem(key: string): void {
    cache.delete(key);
    if (isNativeSqlite && db) {
      const conn = db;
      enqueueWrite(async () => {
        await conn.run('DELETE FROM kv WHERE key = ?;', [key]);
      });
    } else {
      try {
        localStorage.removeItem(key);
      } catch {
        // ignore
      }
    }
  },

  getAllEntries(): Record<string, string> {
    const out: Record<string, string> = {};
    for (const [k, v] of cache.entries()) {
      out[k] = v;
    }
    return out;
  },

  async flush(): Promise<void> {
    await writeQueue;
  },

  isEncryptedNative(): boolean {
    return isNativeSqlite;
  },
};
