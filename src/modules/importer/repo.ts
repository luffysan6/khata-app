import { and, eq, gte, isNull, lte } from 'drizzle-orm';

import {
  db,
  refreshSearchIndex,
  transactions,
  type NewTransactionRow,
} from '@/core';
import type { ExistingTransactionFingerprint } from './dedup';

export async function listExistingFingerprintsForWindow(
  accountId: string,
  minMs: number,
  maxMs: number
): Promise<ExistingTransactionFingerprint[]> {
  return db
    .select({
      id: transactions.id,
      type: transactions.type,
      amountMinor: transactions.amountMinor,
      occurredAt: transactions.occurredAt,
      note: transactions.note,
    })
    .from(transactions)
    .where(
      and(
        isNull(transactions.deletedAt),
        eq(transactions.accountId, accountId),
        gte(transactions.occurredAt, minMs),
        lte(transactions.occurredAt, maxMs)
      )
    );
}

export async function insertImportedTransactionsBatch(
  rows: readonly NewTransactionRow[]
): Promise<void> {
  if (rows.length === 0) {
    return;
  }

  await db.transaction(async (tx) => {
    await tx.insert(transactions).values([...rows]);
  });

  await refreshSearchIndex();
}
