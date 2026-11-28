/// <reference types="node" />
import { DatabaseSync, type SQLInputValue, type StatementSync } from 'node:sqlite';

type BindArg = SQLInputValue;

function toSqlValue(value: unknown): BindArg {
  if (value === undefined || value === null) {
    return null;
  }
  if (typeof value === 'boolean') {
    return value ? 1 : 0;
  }
  if (
    typeof value === 'number' ||
    typeof value === 'string' ||
    typeof value === 'bigint' ||
    value instanceof Uint8Array
  ) {
    return value;
  }
  return String(value);
}

function normalizeBindArgs(args: unknown[]): BindArg[] {
  if (args.length === 1 && Array.isArray(args[0])) {
    return args[0].map(toSqlValue);
  }
  return args.map(toSqlValue);
}

function makeExecuteResult<T>(
  rows: T[],
  changes: number,
  lastInsertRowId: number
) {
  let index = 0;
  return {
    changes,
    lastInsertRowId,
    getAllSync: () => rows,
    getFirstSync: () => rows[0] ?? null,
    resetSync: () => {
      index = 0;
    },
    [Symbol.iterator](): IterableIterator<T> {
      return this;
    },
    next(): IteratorResult<T> {
      if (index < rows.length) {
        return { value: rows[index++], done: false };
      }
      return { value: undefined as never, done: true };
    },
  };
}

function createPreparedStatement(stmt: StatementSync) {
  const runWithMode = (arrayMode: boolean, args: unknown[]) => {
    const bound = normalizeBindArgs(args);
    const hasColumns = stmt.columns().length > 0;

    if (!hasColumns) {
      const info = stmt.run(...bound);
      return makeExecuteResult(
        [],
        Number(info.changes ?? 0),
        Number(info.lastInsertRowid ?? 0)
      );
    }

    stmt.setReturnArrays(arrayMode);
    const rows = stmt.all(...bound);
    return makeExecuteResult(rows, 0, 0);
  };

  return {
    executeSync: (...args: unknown[]) => runWithMode(false, args),
    executeForRawResultSync: (...args: unknown[]) => runWithMode(true, args),
    executeAsync: async (...args: unknown[]) => runWithMode(false, args),
    executeForRawResultAsync: async (...args: unknown[]) => runWithMode(true, args),
    getColumnNamesSync: () => stmt.columns().map((col) => col.name),
    getColumnNamesAsync: async () => stmt.columns().map((col) => col.name),
    finalizeSync: () => undefined,
    finalizeAsync: async () => undefined,
  };
}

class InMemoryExpoSqliteDatabase {
  private inner: DatabaseSync;

  constructor(readonly databasePath: string) {
    this.inner = new DatabaseSync(':memory:');
  }

  reset(): void {
    this.inner.close();
    this.inner = new DatabaseSync(':memory:');
  }

  execSync(source: string): void {
    this.inner.exec(source);
  }

  async execAsync(source: string): Promise<void> {
    this.inner.exec(source);
  }

  prepareSync(source: string) {
    return createPreparedStatement(this.inner.prepare(source));
  }

  async prepareAsync(source: string) {
    return this.prepareSync(source);
  }

  runSync(source: string, ...args: unknown[]) {
    const stmt = this.prepareSync(source);
    const res = stmt.executeSync(...args);
    return { changes: res.changes, lastInsertRowId: res.lastInsertRowId };
  }

  getAllSync<T = unknown>(source: string, ...args: unknown[]): T[] {
    return this.prepareSync(source).executeSync(...args).getAllSync() as T[];
  }

  getFirstSync<T = unknown>(source: string, ...args: unknown[]): T | null {
    return (this.prepareSync(source).executeSync(...args).getFirstSync() as T | null) ?? null;
  }

  withTransactionSync(task: () => void): void {
    this.inner.exec('BEGIN');
    try {
      task();
      this.inner.exec('COMMIT');
    } catch (error) {
      this.inner.exec('ROLLBACK');
      throw error;
    }
  }

  closeSync(): void {
    this.inner.close();
  }
}

const instances = new Map<string, InMemoryExpoSqliteDatabase>();

export function openDatabaseSync(databaseName: string) {
  let db = instances.get(databaseName);
  if (!db) {
    db = new InMemoryExpoSqliteDatabase(databaseName);
    instances.set(databaseName, db);
  }
  return db;
}

export function addDatabaseChangeListener() {
  return { remove: () => undefined };
}

export function __resetTestDatabases(): void {
  for (const db of instances.values()) {
    db.reset();
  }
}
