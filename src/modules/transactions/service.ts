import {
  createId,
  deleteManagedAttachment,
  duplicateManagedAttachment,
  endOfMonthMs,
  eventBus,
  initializeDatabase,
  nowMs,
  startOfMonthMs,
  type TransactionRow,
} from '@/core';
import {
  countNeedsReviewForMonth,
  findAnyTransactionById,
  findDeletedTransactionById,
  findLastUsedAccountId,
  findTransactionById,
  getMonthTotals,
  hardDeleteAllDeletedTransactions,
  hardDeleteExpiredTransactions,
  hardDeleteTransactionRow,
  insertTransaction,
  listAllDeletedTransactionRows,
  listDeletedTransactions,
  listExpiredDeletedTransactionRows,
  listNeedsReviewTransactions,
  listTransactionsForMonth,
  restoreTransactionRow,
  searchTransactions,
  softDeleteTransactionRow,
  updateTransactionRow,
} from './repo';
import { buildLedgerListItems, type LedgerListRow } from './ledger-rows';
import { resolveSearchDateRange } from './search-dates';
import {
  createTransactionInputSchema,
  updateTransactionInputSchema,
  type CreateTransactionInput,
  type DeletedTransactionItem,
  type LedgerFilter,
  type LedgerTransactionItem,
  type MonthSummary,
  type SearchTransactionsFilter,
  type SearchTransactionsResult,
  type UpdateTransactionInput,
} from './schema';

export { buildLedgerListItems, resolveSearchDateRange, type LedgerListRow };

export const TRASH_RETENTION_DAYS = 30;
export const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;

export interface LedgerMonthData {
  summary: MonthSummary;
  needsReviewCount: number;
  items: LedgerTransactionItem[];
}

export async function createTransaction(rawInput: CreateTransactionInput): Promise<TransactionRow> {
  const input = createTransactionInputSchema.parse(rawInput);
  const ts = nowMs();
  const id = createId(ts);

  const row: TransactionRow = {
    id,
    type: input.type,
    amountMinor: input.amountMinor,
    accountId: input.accountId,
    toAccountId: input.type === 'transfer' ? (input.toAccountId ?? null) : null,
    categoryId: input.type === 'transfer' ? null : (input.categoryId ?? null),
    note: (input.note ?? '').trim(),
    occurredAt: input.occurredAt ?? ts,
    attachmentUri: input.attachmentUri ?? null,
    source: input.source ?? 'app',
    recurringId: input.recurringId ?? null,
    needsReview: input.needsReview ?? false,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  };

  await insertTransaction(row);
  await eventBus.emit('transaction.created', {
    id: row.id,
    type: row.type,
    amountMinor: row.amountMinor,
    accountId: row.accountId,
    categoryId: row.categoryId,
    note: row.note,
    occurredAt: row.occurredAt,
  });

  return row;
}

export async function updateTransaction(
  id: string,
  rawInput: UpdateTransactionInput
): Promise<TransactionRow | null> {
  const existing = await findTransactionById(id);
  if (!existing) {
    return null;
  }

  const input = updateTransactionInputSchema.parse(rawInput);
  const ts = nowMs();

  const resolvedCategoryId = input.type === 'transfer' ? null : (input.categoryId ?? null);
  const resolvedToAccountId = input.type === 'transfer' ? (input.toAccountId ?? null) : null;
  const resolvedNeedsReview =
    input.needsReview !== undefined
      ? input.needsReview
      : input.type === 'transfer' || resolvedCategoryId !== null
        ? false
        : existing.needsReview;

  const resolvedAttachmentUri =
    input.attachmentUri !== undefined ? input.attachmentUri : existing.attachmentUri;

  await updateTransactionRow(id, {
    type: input.type,
    amountMinor: input.amountMinor,
    accountId: input.accountId,
    toAccountId: resolvedToAccountId,
    categoryId: resolvedCategoryId,
    note: input.note.trim(),
    occurredAt: input.occurredAt,
    attachmentUri: resolvedAttachmentUri,
    needsReview: resolvedNeedsReview,
    updatedAt: ts,
  });

  if (existing.attachmentUri && existing.attachmentUri !== resolvedAttachmentUri) {
    deleteManagedAttachment(existing.attachmentUri);
  }

  const updated: TransactionRow = {
    ...existing,
    type: input.type,
    amountMinor: input.amountMinor,
    accountId: input.accountId,
    toAccountId: resolvedToAccountId,
    categoryId: resolvedCategoryId,
    note: input.note.trim(),
    occurredAt: input.occurredAt,
    attachmentUri: resolvedAttachmentUri,
    needsReview: resolvedNeedsReview,
    updatedAt: ts,
  };

  await eventBus.emit('transaction.updated', {
    id: updated.id,
    type: updated.type,
    amountMinor: updated.amountMinor,
    accountId: updated.accountId,
    categoryId: updated.categoryId,
    note: updated.note,
    occurredAt: updated.occurredAt,
  });

  return updated;
}

export async function deleteTransaction(id: string): Promise<boolean> {
  const existing = await findTransactionById(id);
  if (!existing) {
    return false;
  }
  await softDeleteTransactionRow(id, nowMs());
  await eventBus.emit('transaction.deleted', { id });
  return true;
}

export async function restoreTransaction(id: string): Promise<TransactionRow | null> {
  await initializeDatabase();
  const existing = await findDeletedTransactionById(id);
  if (!existing) {
    return null;
  }

  const ts = nowMs();
  await restoreTransactionRow(id, ts);
  const restored: TransactionRow = {
    ...existing,
    deletedAt: null,
    updatedAt: ts,
  };

  await eventBus.emit('transaction.updated', {
    id: restored.id,
    type: restored.type,
    amountMinor: restored.amountMinor,
    accountId: restored.accountId,
    categoryId: restored.categoryId,
    note: restored.note,
    occurredAt: restored.occurredAt,
  });

  return restored;
}

export async function getRecentlyDeletedTransactions(
  referenceMs: number = nowMs()
): Promise<DeletedTransactionItem[]> {
  await initializeDatabase();
  return listDeletedTransactions(referenceMs - TRASH_RETENTION_MS);
}

export async function purgeTransaction(id: string): Promise<boolean> {
  await initializeDatabase();
  const existing = await findAnyTransactionById(id);
  if (!existing) {
    return false;
  }

  await hardDeleteTransactionRow(id);
  if (existing.attachmentUri) {
    deleteManagedAttachment(existing.attachmentUri);
  }
  if (existing.deletedAt === null) {
    await eventBus.emit('transaction.deleted', { id });
  }
  return true;
}

export async function purgeAllRecentlyDeleted(): Promise<number> {
  await initializeDatabase();
  const rows = await listAllDeletedTransactionRows();
  if (rows.length === 0) {
    return 0;
  }

  await hardDeleteAllDeletedTransactions();
  for (const row of rows) {
    if (row.attachmentUri) {
      deleteManagedAttachment(row.attachmentUri);
    }
  }
  return rows.length;
}

export async function purgeExpiredDeletedTransactions(
  referenceMs: number = nowMs()
): Promise<number> {
  await initializeDatabase();
  const cutoffMs = referenceMs - TRASH_RETENTION_MS;
  const expired = await listExpiredDeletedTransactionRows(cutoffMs);
  if (expired.length === 0) {
    return 0;
  }

  await hardDeleteExpiredTransactions(cutoffMs);
  for (const row of expired) {
    if (row.attachmentUri) {
      deleteManagedAttachment(row.attachmentUri);
    }
  }
  return expired.length;
}

export async function duplicateTransaction(id: string): Promise<TransactionRow | null> {
  const existing = await findTransactionById(id);
  if (!existing) {
    return null;
  }

  const copiedAttachment = await duplicateManagedAttachment(existing.attachmentUri);

  return createTransaction({
    type: existing.type,
    amountMinor: existing.amountMinor,
    accountId: existing.accountId,
    toAccountId: existing.toAccountId,
    categoryId: existing.categoryId,
    note: existing.note,
    occurredAt: nowMs(),
    attachmentUri: copiedAttachment,
    source: 'app',
    needsReview: existing.needsReview,
  });
}

export async function getTransactionDetail(id: string): Promise<TransactionRow | null> {
  await initializeDatabase();
  return findTransactionById(id);
}

export async function getLastUsedAccountId(): Promise<string | null> {
  await initializeDatabase();
  return findLastUsedAccountId();
}

export async function getLedgerMonthData(
  monthEpochMs: number,
  filter: LedgerFilter = {}
): Promise<LedgerMonthData> {
  await initializeDatabase();
  const start = startOfMonthMs(monthEpochMs);
  const end = endOfMonthMs(monthEpochMs);

  const [summary, needsReviewCount, items] = await Promise.all([
    getMonthTotals(start, end),
    countNeedsReviewForMonth(start, end),
    listTransactionsForMonth(start, end, filter),
  ]);

  return {
    summary,
    needsReviewCount,
    items,
  };
}

export async function searchLedgerTransactions(
  filter: SearchTransactionsFilter = {}
): Promise<SearchTransactionsResult> {
  await initializeDatabase();
  const range = resolveSearchDateRange(filter.datePreset ?? 'all');
  return searchTransactions(filter, range);
}

export async function getNeedsReviewQueue(): Promise<LedgerTransactionItem[]> {
  await initializeDatabase();
  return listNeedsReviewTransactions(100);
}

export async function resolveNeedsReviewEntry(
  id: string,
  categoryId: string | null
): Promise<TransactionRow | null> {
  await initializeDatabase();
  const existing = await findTransactionById(id);
  if (!existing) {
    return null;
  }

  return updateTransaction(id, {
    type: existing.type,
    amountMinor: existing.amountMinor,
    accountId: existing.accountId,
    toAccountId: existing.toAccountId,
    categoryId: existing.type === 'transfer' ? null : categoryId,
    note: existing.note,
    occurredAt: existing.occurredAt,
    attachmentUri: existing.attachmentUri,
    needsReview: false,
  });
}
