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
  readManagedAttachmentBytes,
  withWarmResetSuppressed,
  writeManagedAttachmentBytes,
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
  parseAndSummarizeBackupBytes,
  type DryRunParseResult,
} from './serializer';
import { buildZipArchive, type ZipEntryInput } from './zip';

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const utf8Encoder = new TextEncoder();

async function shareFileContent(
  filename: string,
  content: string | Uint8Array,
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

async function buildCurrentBackupPayload(exportedAt: number): Promise<string> {
  const tables = await readAllTablesForBackup();
  const contributors = moduleRegistry.getBackupTableContributors();
  const moduleTables: Record<string, unknown[]> = {};
  for (const contributor of contributors) {
    moduleTables[contributor.key] = await contributor.exportRows();
  }

  return buildBackupJson({
    exportedAt,
    ...tables,
    ...(Object.keys(moduleTables).length > 0 ? { moduleTables } : {}),
  });
}

export async function exportJsonBackup(): Promise<number> {
  await initializeDatabase();
  const ts = nowMs();
  const json = await buildCurrentBackupPayload(ts);
  const dateTag = format(ts, 'yyyy-MM-dd');

  await shareFileContent(
    `ledger-backup-${dateTag}.json`,
    json,
    'application/json',
    'Export Ledger JSON backup'
  );

  await setLastExportedAt(ts);
  return ts;
}

/**
 * Exports a portable `.zip` archive containing `backup.json` and all referenced receipt attachments.
 */
export async function exportZipBackup(): Promise<{ exportedAt: number; attachmentCount: number }> {
  await initializeDatabase();
  const ts = nowMs();
  const json = await buildCurrentBackupPayload(ts);
  const referenced = await listAllReferencedAttachmentUris();

  const entries: ZipEntryInput[] = [
    { name: 'backup.json', data: utf8Encoder.encode(json) },
  ];
  const seenKeys = new Set<string>();

  for (const uri of referenced) {
    const fileData = await readManagedAttachmentBytes(uri);
    if (!fileData || seenKeys.has(fileData.key)) {
      continue;
    }
    seenKeys.add(fileData.key);
    entries.push({ name: fileData.key, data: fileData.bytes });
  }

  const archiveBytes = buildZipArchive(entries);
  const dateTag = format(ts, 'yyyy-MM-dd');

  await shareFileContent(
    `ledger-archive-${dateTag}.zip`,
    archiveBytes,
    'application/zip',
    'Export full Ledger archive (.zip)'
  );

  await setLastExportedAt(ts);
  return { exportedAt: ts, attachmentCount: seenKeys.size };
}

export async function exportCsvTransactions(): Promise<void> {
  await initializeDatabase();
  const { txRows, accountRows, categoryRows } = await readActiveDataForCsv();
  const csv = buildTransactionsCsv(txRows, accountRows, categoryRows);
  const dateTag = format(nowMs(), 'yyyy-MM-dd');

  await shareFileContent(
    `ledger-transactions-${dateTag}.csv`,
    csv,
    'text/csv',
    'Export Ledger CSV'
  );
}

export async function pickAndDryRunBackupImport(): Promise<DryRunParseResult | null> {
  const picked = await withWarmResetSuppressed(() =>
    DocumentPicker.getDocumentAsync({
      type: [
        'application/json',
        'application/zip',
        'application/x-zip-compressed',
        'text/plain',
        '*/*',
      ],
      copyToCacheDirectory: true,
      multiple: false,
    })
  );

  if (picked.canceled || !picked.assets[0]) {
    return null;
  }

  const asset = picked.assets[0];
  const file = new File(asset.uri);
  const bytes = await file.bytes();
  return parseAndSummarizeBackupBytes(
    bytes,
    asset.name ?? '',
    moduleRegistry.getBackupTableContributors()
  );
}

export async function commitBackupRestore(
  payload: BackupPayload,
  bundledAttachments?: Record<string, Uint8Array>
): Promise<void> {
  await initializeDatabase();
  await restoreBackupTransactionally(payload, moduleRegistry.getBackupTableContributors());

  if (bundledAttachments) {
    for (const [key, bytes] of Object.entries(bundledAttachments)) {
      await writeManagedAttachmentBytes(key, bytes);
    }
  }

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
