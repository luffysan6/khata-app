import { format } from 'date-fns';

import { ATTACHMENTS_PREFIX, toPortableAttachmentKey } from '@/core/attachment-keys';
import type { BackupTableContributor } from '@/core/registry';
import type {
  AccountRow,
  CategoryRow,
  TransactionRow,
} from '@/core/db/schema';
import { sumMinor } from '@/core/money';
import {
  BACKUP_VERSION,
  backupPayloadSchema,
  type BackupPayload,
  type ImportDryRunSummary,
} from './schema';
import { isZipArchiveBytes, parseZipArchive } from './zip';

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function minorToCsvAmount(amountMinor: number): string {
  const abs = Math.abs(amountMinor);
  const rupees = Math.trunc(abs / 100);
  const paise = abs % 100;
  const sign = amountMinor < 0 ? '-' : '';
  return `${sign}${rupees}.${paise.toString().padStart(2, '0')}`;
}

/**
 * Serializes non-deleted transactions into a spreadsheet-friendly RFC-4180 CSV string.
 */
export function buildTransactionsCsv(
  txs: readonly TransactionRow[],
  accounts: readonly AccountRow[],
  categories: readonly CategoryRow[]
): string {
  const accountMap = new Map(accounts.map((a) => [a.id, a.name]));
  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));

  const lines: string[] = [
    'date,time,type,amount,account,to_account,category,note,source,needs_review,attachment',
  ];

  for (const tx of txs) {
    if (tx.deletedAt !== null) {
      continue;
    }

    const dt = new Date(tx.occurredAt);
    const cells = [
      format(dt, 'yyyy-MM-dd'),
      format(dt, 'HH:mm:ss'),
      tx.type,
      minorToCsvAmount(tx.amountMinor),
      accountMap.get(tx.accountId) ?? '',
      tx.toAccountId ? (accountMap.get(tx.toAccountId) ?? '') : '',
      tx.categoryId ? (categoryMap.get(tx.categoryId) ?? '') : '',
      tx.note,
      tx.source,
      tx.needsReview ? 'true' : 'false',
      tx.attachmentUri ?? '',
    ].map(escapeCsvCell);

    lines.push(cells.join(','));
  }

  return `${lines.join('\r\n')}\r\n`;
}

export function buildBackupJson(data: Omit<BackupPayload, 'version'>): string {
  const payload: BackupPayload = {
    version: BACKUP_VERSION,
    ...data,
    transactions: data.transactions.map((tx) => ({
      ...tx,
      attachmentUri: toPortableAttachmentKey(tx.attachmentUri),
    })),
  };
  return JSON.stringify(payload, null, 2);
}

export type DryRunParseResult =
  | {
      ok: true;
      payload: BackupPayload;
      summary: ImportDryRunSummary;
      bundledAttachments?: Record<string, Uint8Array>;
    }
  | { ok: false; error: string };

function validateBackupReferences(payload: BackupPayload): string | null {
  const accountIds = new Set(payload.accounts.map((a) => a.id));
  const categoryIds = new Set(payload.categories.map((c) => c.id));

  for (const tx of payload.transactions) {
    if (!accountIds.has(tx.accountId)) {
      return `Backup has transaction (${tx.id}) referencing missing account (${tx.accountId})`;
    }
    if (tx.toAccountId !== null && !accountIds.has(tx.toAccountId)) {
      return `Backup has transaction (${tx.id}) referencing missing destination account (${tx.toAccountId})`;
    }
    if (tx.type === 'transfer' && (!tx.toAccountId || tx.toAccountId === tx.accountId)) {
      return `Backup has invalid transfer transaction (${tx.id})`;
    }
    if (tx.categoryId !== null && !categoryIds.has(tx.categoryId)) {
      return `Backup has transaction (${tx.id}) referencing missing category (${tx.categoryId})`;
    }
  }

  for (const budget of payload.budgets) {
    if (!categoryIds.has(budget.categoryId)) {
      return `Backup has budget (${budget.id}) referencing missing category (${budget.categoryId})`;
    }
  }

  for (const rule of payload.recurringRules) {
    if (!accountIds.has(rule.accountId)) {
      return `Backup has recurring rule (${rule.id}) referencing missing account (${rule.accountId})`;
    }
    if (rule.toAccountId !== null && !accountIds.has(rule.toAccountId)) {
      return `Backup has recurring rule (${rule.id}) referencing missing destination account (${rule.toAccountId})`;
    }
    if (rule.categoryId !== null && !categoryIds.has(rule.categoryId)) {
      return `Backup has recurring rule (${rule.id}) referencing missing category (${rule.categoryId})`;
    }
  }

  return null;
}

/**
 * Validates raw JSON backup text with Zod, cross-table referential integrity, and
 * registered module table contributors, returning a non-destructive dry-run summary.
 */
export function validateAndSummarizeBackup(
  rawJson: string,
  contributors: readonly BackupTableContributor[] = []
): DryRunParseResult {
  let rawObj: unknown;
  try {
    rawObj = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'Selected file is not valid JSON' };
  }

  const parsed = backupPayloadSchema.safeParse(rawObj);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return {
      ok: false,
      error: firstIssue
        ? `Invalid backup format (${firstIssue.path.join('.') || 'root'}: ${firstIssue.message})`
        : 'Invalid backup file format',
    };
  }

  const rawPayload = parsed.data;
  const refError = validateBackupReferences(rawPayload);
  if (refError) {
    return { ok: false, error: refError };
  }

  let normalizedModuleTables: Record<string, unknown[]> | undefined = rawPayload.moduleTables
    ? { ...rawPayload.moduleTables }
    : undefined;

  if (contributors.length > 0 && rawPayload.moduleTables) {
    const coreIds = {
      accountIds: new Set(rawPayload.accounts.map((a) => a.id)),
      categoryIds: new Set(rawPayload.categories.map((c) => c.id)),
      transactionIds: new Set(rawPayload.transactions.map((t) => t.id)),
    };
    const nextTables: Record<string, unknown[]> = { ...rawPayload.moduleTables };
    for (const contributor of contributors) {
      const rawRows = rawPayload.moduleTables[contributor.key];
      if (!rawRows) {
        continue;
      }
      const checked = contributor.validateRows(rawRows, coreIds);
      if (!checked.ok) {
        return { ok: false, error: checked.error };
      }
      nextTables[contributor.key] = checked.data;
    }
    normalizedModuleTables = nextTables;
  }

  const payload: BackupPayload = {
    ...rawPayload,
    transactions: rawPayload.transactions.map((tx) => ({
      ...tx,
      attachmentUri: toPortableAttachmentKey(tx.attachmentUri),
    })),
    ...(normalizedModuleTables ? { moduleTables: normalizedModuleTables } : {}),
  };
  const activeTxs = payload.transactions.filter((t) => t.deletedAt === null);

  const totalIncomeMinor = sumMinor(
    activeTxs.filter((t) => t.type === 'income').map((t) => t.amountMinor)
  );
  const totalExpenseMinor = sumMinor(
    activeTxs.filter((t) => t.type === 'expense').map((t) => t.amountMinor)
  );

  return {
    ok: true,
    payload,
    summary: {
      version: payload.version,
      exportedAt: payload.exportedAt,
      counts: {
        accounts: payload.accounts.filter((r) => r.deletedAt === null).length,
        categories: payload.categories.filter((r) => r.deletedAt === null).length,
        transactions: payload.transactions.filter((r) => r.deletedAt === null).length,
        budgets: payload.budgets.filter((r) => r.deletedAt === null).length,
        recurringRules: payload.recurringRules.filter((r) => r.deletedAt === null).length,
        keywordRules: payload.keywordRules.filter((r) => r.deletedAt === null).length,
        settings: payload.settings.filter((r) => r.deletedAt === null).length,
      },
      activeTransactions: activeTxs.length,
      totalIncomeMinor,
      totalExpenseMinor,
    },
  };
}

const utf8Decoder = new TextDecoder('utf-8', { fatal: false });

/**
 * Parses either raw JSON bytes or a `.zip` backup archive containing `backup.json` + `attachments/`.
 */
export function parseAndSummarizeBackupBytes(
  bytes: Uint8Array,
  fileName: string = '',
  contributors: readonly BackupTableContributor[] = []
): DryRunParseResult {
  const looksLikeZip = isZipArchiveBytes(bytes) || fileName.toLowerCase().endsWith('.zip');
  if (!looksLikeZip) {
    return validateAndSummarizeBackup(utf8Decoder.decode(bytes), contributors);
  }

  let archiveFiles: Map<string, Uint8Array>;
  try {
    archiveFiles = parseZipArchive(bytes);
  } catch (err: unknown) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Selected ZIP archive could not be read',
    };
  }

  const backupJsonBytes = archiveFiles.get('backup.json');
  if (!backupJsonBytes) {
    return { ok: false, error: 'ZIP archive does not contain backup.json' };
  }

  const parsed = validateAndSummarizeBackup(utf8Decoder.decode(backupJsonBytes), contributors);
  if (!parsed.ok) {
    return parsed;
  }

  const bundledAttachments: Record<string, Uint8Array> = {};
  for (const [entryName, entryBytes] of archiveFiles.entries()) {
    if (!entryName.startsWith(ATTACHMENTS_PREFIX)) {
      continue;
    }
    const baseName = entryName.slice(ATTACHMENTS_PREFIX.length);
    if (!baseName || baseName.includes('/')) {
      continue;
    }
    bundledAttachments[`${ATTACHMENTS_PREFIX}${baseName}`] = entryBytes;
  }

  const attachmentCount = Object.keys(bundledAttachments).length;
  return {
    ok: true,
    payload: parsed.payload,
    summary: {
      ...parsed.summary,
      bundledAttachmentCount: attachmentCount,
    },
    ...(attachmentCount > 0 ? { bundledAttachments } : {}),
  };
}
