import { and, asc, eq, inArray, isNull } from 'drizzle-orm';

import {
  categories,
  createId,
  db,
  nowMs,
  transactionSplits,
  type NewTransactionSplitRow,
  type TransactionSplitRow,
} from '@/core';
import type {
  SplitDraftItem,
  TransactionSplitItem,
  TransactionSplitSummary,
} from './schema';

export async function listSplitsForTransaction(
  transactionId: string
): Promise<TransactionSplitItem[]> {
  const rows = await db
    .select({
      id: transactionSplits.id,
      transactionId: transactionSplits.transactionId,
      categoryId: transactionSplits.categoryId,
      categoryName: categories.name,
      categoryColor: categories.color,
      amountMinor: transactionSplits.amountMinor,
      note: transactionSplits.note,
      sort: transactionSplits.sort,
    })
    .from(transactionSplits)
    .leftJoin(categories, eq(transactionSplits.categoryId, categories.id))
    .where(
      and(
        eq(transactionSplits.transactionId, transactionId),
        isNull(transactionSplits.deletedAt)
      )
    )
    .orderBy(asc(transactionSplits.sort));

  return rows.map((row) => ({
    id: row.id,
    transactionId: row.transactionId,
    categoryId: row.categoryId,
    categoryName: row.categoryName ?? null,
    categoryColor: row.categoryColor ?? null,
    amountMinor: row.amountMinor,
    note: row.note,
    sort: row.sort,
  }));
}

export async function listSplitSummariesByTransactionIds(
  transactionIds: readonly string[]
): Promise<Map<string, TransactionSplitSummary>> {
  const map = new Map<string, TransactionSplitSummary>();
  if (transactionIds.length === 0) {
    return map;
  }

  const rows = await db
    .select({
      transactionId: transactionSplits.transactionId,
      categoryName: categories.name,
    })
    .from(transactionSplits)
    .leftJoin(categories, eq(transactionSplits.categoryId, categories.id))
    .where(
      and(
        inArray(transactionSplits.transactionId, [...transactionIds]),
        isNull(transactionSplits.deletedAt)
      )
    )
    .orderBy(asc(transactionSplits.sort));

  const grouped = new Map<string, string[]>();
  for (const row of rows) {
    const label = row.categoryName ?? 'Uncategorized';
    const list = grouped.get(row.transactionId);
    if (list) {
      list.push(label);
    } else {
      grouped.set(row.transactionId, [label]);
    }
  }

  for (const [txId, labels] of grouped.entries()) {
    if (labels.length < 2) {
      continue;
    }
    const preview = labels.slice(0, 2).join(' + ');
    const summaryText =
      labels.length > 2 ? `Split (${labels.length}): ${preview} +${labels.length - 2}` : `Split (${labels.length}): ${preview}`;
    map.set(txId, {
      count: labels.length,
      summaryText,
    });
  }

  return map;
}

export async function replaceSplitsForTransactionRow(
  transactionId: string,
  items: readonly SplitDraftItem[],
  ts: number = nowMs()
): Promise<void> {
  await db.transaction(async (tx) => {
    await tx
      .delete(transactionSplits)
      .where(eq(transactionSplits.transactionId, transactionId));

    if (items.length === 0) {
      return;
    }

    const rows: NewTransactionSplitRow[] = items.map((item, idx) => ({
      id: createId(ts + idx),
      transactionId,
      categoryId: item.categoryId,
      amountMinor: item.amountMinor,
      note: (item.note ?? '').trim(),
      sort: idx,
      createdAt: ts,
      updatedAt: ts,
      deletedAt: null,
    }));

    await tx.insert(transactionSplits).values(rows);
  });
}

export async function listAllTransactionSplitsForBackup(): Promise<TransactionSplitRow[]> {
  return db
    .select()
    .from(transactionSplits)
    .orderBy(asc(transactionSplits.transactionId), asc(transactionSplits.sort));
}
