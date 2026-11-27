import { recordDiagnostic } from '../diagnostics';

let ftsEnabled = false;

export interface SqliteExecutor {
  execSync: (source: string) => void;
}

/**
 * Normalizes a free-text user search query into a safe SQLite FTS5 prefix MATCH expression.
 * Returns null if the query has no searchable alphanumeric tokens.
 */
export function buildFtsMatchQuery(rawQuery: string): string | null {
  const tokens = rawQuery
    .trim()
    .toLowerCase()
    .split(/[^a-z0-9\u0900-\u097f]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  if (tokens.length === 0) {
    return null;
  }

  return tokens.map((t) => `"${t}"*`).join(' AND ');
}

export function isTransactionsFtsEnabled(): boolean {
  return ftsEnabled;
}

const FTS_SETUP_SQL = `
CREATE VIRTUAL TABLE IF NOT EXISTS transactions_fts USING fts5(
  tx_id UNINDEXED,
  note,
  category_name,
  account_name
);

CREATE TRIGGER IF NOT EXISTS transactions_ai_fts
AFTER INSERT ON transactions
WHEN NEW.deleted_at IS NULL
BEGIN
  INSERT INTO transactions_fts (tx_id, note, category_name, account_name)
  VALUES (
    NEW.id,
    NEW.note,
    coalesce((SELECT name FROM categories WHERE id = NEW.category_id), ''),
    trim(
      coalesce((SELECT name FROM accounts WHERE id = NEW.account_id), '') || ' ' ||
      coalesce((SELECT name FROM accounts WHERE id = NEW.to_account_id), '')
    )
  );
END;

CREATE TRIGGER IF NOT EXISTS transactions_au_fts
AFTER UPDATE ON transactions
BEGIN
  DELETE FROM transactions_fts WHERE tx_id = OLD.id;
  INSERT INTO transactions_fts (tx_id, note, category_name, account_name)
  SELECT
    NEW.id,
    NEW.note,
    coalesce((SELECT name FROM categories WHERE id = NEW.category_id), ''),
    trim(
      coalesce((SELECT name FROM accounts WHERE id = NEW.account_id), '') || ' ' ||
      coalesce((SELECT name FROM accounts WHERE id = NEW.to_account_id), '')
    )
  WHERE NEW.deleted_at IS NULL;
END;

CREATE TRIGGER IF NOT EXISTS transactions_ad_fts
AFTER DELETE ON transactions
BEGIN
  DELETE FROM transactions_fts WHERE tx_id = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS accounts_au_fts
AFTER UPDATE OF name ON accounts
BEGIN
  DELETE FROM transactions_fts
  WHERE tx_id IN (SELECT id FROM transactions WHERE account_id = NEW.id OR to_account_id = NEW.id);
  INSERT INTO transactions_fts (tx_id, note, category_name, account_name)
  SELECT
    t.id,
    t.note,
    coalesce((SELECT name FROM categories WHERE id = t.category_id), ''),
    trim(
      coalesce((SELECT name FROM accounts WHERE id = t.account_id), '') || ' ' ||
      coalesce((SELECT name FROM accounts WHERE id = t.to_account_id), '')
    )
  FROM transactions t
  WHERE t.deleted_at IS NULL AND (t.account_id = NEW.id OR t.to_account_id = NEW.id);
END;

CREATE TRIGGER IF NOT EXISTS categories_au_fts
AFTER UPDATE OF name ON categories
BEGIN
  DELETE FROM transactions_fts
  WHERE tx_id IN (SELECT id FROM transactions WHERE category_id = NEW.id);
  INSERT INTO transactions_fts (tx_id, note, category_name, account_name)
  SELECT
    t.id,
    t.note,
    coalesce((SELECT name FROM categories WHERE id = t.category_id), ''),
    trim(
      coalesce((SELECT name FROM accounts WHERE id = t.account_id), '') || ' ' ||
      coalesce((SELECT name FROM accounts WHERE id = t.to_account_id), '')
    )
  FROM transactions t
  WHERE t.deleted_at IS NULL AND t.category_id = NEW.id;
END;
`;

const FTS_REBUILD_SQL = `
DELETE FROM transactions_fts;
INSERT INTO transactions_fts (tx_id, note, category_name, account_name)
SELECT
  t.id,
  t.note,
  coalesce(c.name, ''),
  trim(coalesce(a.name, '') || ' ' || coalesce(ta.name, ''))
FROM transactions t
LEFT JOIN accounts a ON t.account_id = a.id
LEFT JOIN accounts ta ON t.to_account_id = ta.id
LEFT JOIN categories c ON t.category_id = c.id
WHERE t.deleted_at IS NULL;
`;

/**
 * Ensures the FTS5 virtual table and sync triggers exist and backfills active rows if needed.
 * Non-fatal: falls back gracefully if a test stub or SQLite build lacks FTS5.
 */
export function ensureTransactionsFts(executor: SqliteExecutor): boolean {
  try {
    executor.execSync(FTS_SETUP_SQL);
    executor.execSync(FTS_REBUILD_SQL);
    ftsEnabled = true;
    return true;
  } catch (err: unknown) {
    ftsEnabled = false;
    recordDiagnostic('db.ftsSetup', err);
    return false;
  }
}

export function rebuildTransactionsFts(executor: SqliteExecutor): void {
  if (!ftsEnabled) {
    return;
  }
  try {
    executor.execSync(FTS_REBUILD_SQL);
  } catch (err: unknown) {
    recordDiagnostic('db.ftsRebuild', err);
  }
}
