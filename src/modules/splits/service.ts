import {
  db,
  eventBus,
  initializeDatabase,
  nowMs,
  transactionSplits,
  type BackupTableContributor,
  type TransactionSplitRow,
} from '@/core';
import {
  listAllTransactionSplitsForBackup,
  listSplitSummariesByTransactionIds,
  listSplitsForTransaction,
  replaceSplitsForTransactionRow,
} from './repo';
import {
  validateSplitsForTotal,
  validateTransactionSplitBackupRows,
  type SplitDraftItem,
  type TransactionSplitItem,
  type TransactionSplitSummary,
} from './schema';

export async function getSplitsForTransaction(
  transactionId: string
): Promise<TransactionSplitItem[]> {
  await initializeDatabase();
  return listSplitsForTransaction(transactionId);
}

export async function getSplitSummariesForTransactions(
  transactionIds: readonly string[]
): Promise<Map<string, TransactionSplitSummary>> {
  await initializeDatabase();
  return listSplitSummariesByTransactionIds(transactionIds);
}

/**
 * Replaces or clears split allocations for a transaction while strictly enforcing SUM(splits) === totalAmountMinor.
 */
export async function saveSplitsForTransaction(
  transactionId: string,
  totalAmountMinor: number,
  drafts: readonly SplitDraftItem[]
): Promise<void> {
  const validation = validateSplitsForTotal(drafts, totalAmountMinor);
  if (!validation.ok) {
    throw new Error(validation.error);
  }

  await initializeDatabase();
  const ts = nowMs();
  if (validation.mode === 'clear') {
    await replaceSplitsForTransactionRow(transactionId, [], ts);
  } else {
    await replaceSplitsForTransactionRow(transactionId, validation.items, ts);
  }

  await eventBus.emit('budget.updated', { id: '*' });
  await eventBus.emit('transactions.bulkChanged', { reason: 'split.updated' });
}

type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const splitsBackupContributors: BackupTableContributor[] = [
  {
    key: 'transactionSplits',
    order: 3,
    exportRows: () => listAllTransactionSplitsForBackup(),
    validateRows: (rows, coreIds) =>
      validateTransactionSplitBackupRows(rows, coreIds.transactionIds, coreIds.categoryIds),
    clearRows: async (tx) => {
      await (tx as DbTx).delete(transactionSplits);
    },
    restoreRows: async (tx, rows) => {
      await (tx as DbTx).insert(transactionSplits).values(rows as TransactionSplitRow[]);
    },
  },
];
