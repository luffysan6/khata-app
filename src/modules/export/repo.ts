import { asc, desc, isNotNull, isNull } from 'drizzle-orm';

import {
  accounts,
  budgets,
  categories,
  db,
  keywordRules,
  recurringRules,
  refreshSearchIndex,
  settings,
  transactions,
  type BackupTableContributor,
} from '@/core';
import type { BackupPayload } from './schema';

export async function readAllTablesForBackup(): Promise<
  Omit<BackupPayload, 'version' | 'exportedAt' | 'moduleTables'>
> {
  const [
    accountRows,
    categoryRows,
    txRows,
    budgetRows,
    recurringRows,
    keywordRows,
    settingRows,
  ] = await Promise.all([
    db.select().from(accounts).orderBy(asc(accounts.sort)),
    db.select().from(categories).orderBy(asc(categories.sort)),
    db.select().from(transactions).orderBy(desc(transactions.occurredAt)),
    db.select().from(budgets),
    db.select().from(recurringRules),
    db.select().from(keywordRules),
    db.select().from(settings),
  ]);

  return {
    accounts: accountRows,
    categories: categoryRows,
    transactions: txRows,
    budgets: budgetRows,
    recurringRules: recurringRows,
    keywordRules: keywordRows,
    settings: settingRows,
  };
}

export async function readActiveDataForCsv() {
  const [txRows, accountRows, categoryRows] = await Promise.all([
    db
      .select()
      .from(transactions)
      .where(isNull(transactions.deletedAt))
      .orderBy(desc(transactions.occurredAt)),
    db.select().from(accounts),
    db.select().from(categories),
  ]);

  return { txRows, accountRows, categoryRows };
}

export async function getOldestTransactionTimestamp(): Promise<number | null> {
  const rows = await db
    .select({ occurredAt: transactions.occurredAt })
    .from(transactions)
    .where(isNull(transactions.deletedAt))
    .orderBy(asc(transactions.occurredAt))
    .limit(1);
  return rows[0]?.occurredAt ?? null;
}

export async function listAllReferencedAttachmentUris(): Promise<string[]> {
  const rows = await db
    .select({ attachmentUri: transactions.attachmentUri })
    .from(transactions)
    .where(isNotNull(transactions.attachmentUri));
  return rows
    .map((r) => r.attachmentUri)
    .filter((uri): uri is string => typeof uri === 'string' && uri.length > 0);
}

/**
 * Replaces local database tables (plus registered module tables) with validated backup rows inside a single transaction.
 */
export async function restoreBackupTransactionally(
  payload: BackupPayload,
  contributors: readonly BackupTableContributor[] = []
): Promise<void> {
  db.transaction((tx) => {
    for (const contributor of [...contributors].reverse()) {
      contributor.clearRows(tx);
    }

    tx.delete(transactions).run();
    tx.delete(budgets).run();
    tx.delete(recurringRules).run();
    tx.delete(keywordRules).run();
    tx.delete(settings).run();
    tx.delete(categories).run();
    tx.delete(accounts).run();

    if (payload.accounts.length > 0) {
      tx.insert(accounts).values(payload.accounts).run();
    }
    if (payload.categories.length > 0) {
      tx.insert(categories).values(payload.categories).run();
    }
    if (payload.transactions.length > 0) {
      tx.insert(transactions).values(payload.transactions).run();
    }
    if (payload.budgets.length > 0) {
      tx.insert(budgets).values(payload.budgets).run();
    }
    if (payload.recurringRules.length > 0) {
      tx.insert(recurringRules).values(payload.recurringRules).run();
    }
    if (payload.keywordRules.length > 0) {
      tx.insert(keywordRules).values(payload.keywordRules).run();
    }
    if (payload.settings.length > 0) {
      tx.insert(settings).values(payload.settings).run();
    }

    const extraTables = payload.moduleTables ?? {};
    for (const contributor of contributors) {
      const rows = extraTables[contributor.key];
      if (rows && rows.length > 0) {
        contributor.restoreRows(tx, rows);
      }
    }
  });

  refreshSearchIndex();
}
