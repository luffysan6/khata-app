import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { migrate } from 'drizzle-orm/expo-sqlite/migrator';
import { openDatabaseSync } from 'expo-sqlite';

import migrations from '../../../drizzle/migrations';
import { ensureTransactionsFts, rebuildTransactionsFts } from './fts';
import { schema } from './schema';
import { seedIfEmpty } from './seed';

const DB_NAME = 'ledger.db';

const sqlite = openDatabaseSync(DB_NAME, {
  enableChangeListener: true,
});

export const db: ExpoSQLiteDatabase<typeof schema> = drizzle(sqlite, { schema });
export type AppDatabase = typeof db;

let initPromise: Promise<AppDatabase> | null = null;

/**
 * Runs SQLite pragmas, Drizzle migrations, FTS5 search setup, and initial idempotent seeding once.
 * Safe to call concurrently from UI startup or background headless handlers.
 */
export function initializeDatabase(): Promise<AppDatabase> {
  if (!initPromise) {
    initPromise = (async () => {
      sqlite.execSync('PRAGMA journal_mode = WAL;');
      sqlite.execSync('PRAGMA foreign_keys = ON;');
      await migrate(db, migrations);
      await seedIfEmpty(db);
      ensureTransactionsFts(sqlite);
      return db;
    })().catch((error) => {
      initPromise = null;
      throw error;
    });
  }

  return initPromise;
}

export function refreshSearchIndex(): void {
  rebuildTransactionsFts(sqlite);
}

export function resetDatabaseClientForTests(): void {
  initPromise = null;
}
