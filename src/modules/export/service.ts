import { format } from 'date-fns';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import {
  cleanupOrphanedAttachments,
  eventBus,
  initializeDatabase,
  moduleRegistry,
  nowMs,
  withWarmResetSuppressed,
} from '@/core';
import {
  getBackupReminderSnoozedAt,
  getLastExportedAt,
  setBackupReminderSnoozedAt,
  setLastExportedAt,
} from '@/modules/settings';
import {
  getOldestTransactionTimestamp,
  listAllReferencedAttachmentUris,
  readActiveDataForCsv,
  readAllTablesForBackup,
  restoreBackupTransactionally,
} from './repo';
import type { BackupPayload } from './schema';
import {
  buildBackupJson,
  buildTransactionsCsv,
  validateAndSummarizeBackup,
  type DryRunParseResult,
} from './serializer';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

async function shareTextFile(
  filename: string,
  content: string,
  mimeType: string,
  dialogTitle: string
): Promise<void> {
  const available = await Sharing.isAvailableAsync();
  if (!available) {
    throw new Error('System share sheet is unavailable on this device');
  }

  const file = new File(Paths.cache, filename);
  file.create({ overwrite: true });
  await file.write(content);

  await withWarmResetSuppressed(() =>
    Sharing.shareAsync(file.uri, {
      mimeType,
      dialogTitle,
    })
  );
}

export async function exportJsonBackup(): Promise<number> {
  await initializeDatabase();
  const ts = nowMs();
  const tables = await readAllTablesForBackup();
  const contributors = moduleRegistry.getBackupTableContributors();
  const moduleTables: Record<string, unknown[]> = {};
  for (const contributor of contributors) {
    moduleTables[contributor.key] = await contributor.exportRows();
  }

  const json = buildBackupJson({
    exportedAt: ts,
    ...tables,
    ...(Object.keys(moduleTables).length > 0 ? { moduleTables } : {}),
  });
  const dateTag = format(ts, 'yyyy-MM-dd');

  await shareTextFile(
    `ledger-backup-${dateTag}.json`,
    json,
    'application/json',
    'Export Ledger JSON backup'
  );

  await setLastExportedAt(ts);
  return ts;
}

export async function exportCsvTransactions(): Promise<void> {
  await initializeDatabase();
  const { txRows, accountRows, categoryRows } = await readActiveDataForCsv();
  const csv = buildTransactionsCsv(txRows, accountRows, categoryRows);
  const dateTag = format(nowMs(), 'yyyy-MM-dd');

  await shareTextFile(
    `ledger-transactions-${dateTag}.csv`,
    csv,
    'text/csv',
    'Export Ledger CSV'
  );
}

export async function pickAndDryRunBackupImport(): Promise<DryRunParseResult | null> {
  const picked = await withWarmResetSuppressed(() =>
    DocumentPicker.getDocumentAsync({
      type: ['application/json', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
      multiple: false,
    })
  );

  if (picked.canceled || !picked.assets[0]) {
    return null;
  }

  const file = new File(picked.assets[0].uri);
  const rawText = await file.text();
  return validateAndSummarizeBackup(rawText, moduleRegistry.getBackupTableContributors());
}

export async function commitBackupRestore(payload: BackupPayload): Promise<void> {
  await initializeDatabase();
  await restoreBackupTransactionally(payload, moduleRegistry.getBackupTableContributors());
  await eventBus.emit('account.updated', { id: '*' });
  await eventBus.emit('category.updated', { id: '*' });
  await eventBus.emit('budget.updated', { id: '*' });
  await eventBus.emit('tag.updated', { id: '*' });
  await eventBus.emit('transactions.bulkChanged', { reason: 'import' });
  await eventBus.emit('notification.refreshRequested', { reason: 'import' });
}

export async function shouldShowMonthlyBackupReminder(
  referenceMs: number = nowMs()
): Promise<boolean> {
  await initializeDatabase();
  const [lastExportedAt, snoozedAt, oldestTxAt] = await Promise.all([
    getLastExportedAt(),
    getBackupReminderSnoozedAt(),
    getOldestTransactionTimestamp(),
  ]);

  if (oldestTxAt === null) {
    return false;
  }

  if (snoozedAt !== null && referenceMs - snoozedAt < SEVEN_DAYS_MS) {
    return false;
  }

  const baseline = lastExportedAt ?? oldestTxAt;
  return referenceMs - baseline >= THIRTY_DAYS_MS;
}

export async function snoozeMonthlyBackupReminder(): Promise<void> {
  await setBackupReminderSnoozedAt(nowMs());
}

export async function cleanupUnusedReceiptFiles(): Promise<number> {
  await initializeDatabase();
  const referenced = await listAllReferencedAttachmentUris();
  return cleanupOrphanedAttachments(referenced);
}
