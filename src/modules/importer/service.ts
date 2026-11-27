import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

import {
  createId,
  eventBus,
  getActiveCurrencyConfig,
  initializeDatabase,
  nowMs,
  withWarmResetSuppressed,
  type NewTransactionRow,
} from '@/core';
import { getActiveCategories } from '@/modules/categories';
import { loadParserContext, runParserPipeline } from '@/modules/parser';
import { getCurrencyConfig } from '@/modules/settings';
import {
  inferCsvColumnMapping,
  parseCsvGrid,
  parseCsvToDraftRows,
  type CsvColumnMapping,
  type ParsedStatementDraft,
} from './csv';
import { IMPORT_DEDUP_WINDOW_MS, matchDuplicatesAgainstExisting } from './dedup';
import {
  insertImportedTransactionsBatch,
  listExistingFingerprintsForWindow,
} from './repo';
import type { CsvImportPreview, ImportCandidateItem } from './schema';
import { parsePastedStatementText } from './sms-parser';

async function enrichAndDeduplicateDrafts(
  drafts: readonly ParsedStatementDraft[],
  accountId: string
): Promise<ImportCandidateItem[]> {
  if (drafts.length === 0) {
    return [];
  }

  const [parserCtx, activeCategories] = await Promise.all([
    loadParserContext(),
    getActiveCategories(),
  ]);

  const catById = new Map(activeCategories.map((c) => [c.id, c]));

  let minMs = drafts[0].occurredAt;
  let maxMs = drafts[0].occurredAt;
  for (const d of drafts) {
    if (d.occurredAt < minMs) minMs = d.occurredAt;
    if (d.occurredAt > maxMs) maxMs = d.occurredAt;
  }

  const existing = await listExistingFingerprintsForWindow(
    accountId,
    minMs - IMPORT_DEDUP_WINDOW_MS,
    maxMs + IMPORT_DEDUP_WINDOW_MS
  );
  const dupMatches = matchDuplicatesAgainstExisting(drafts, existing);

  return drafts.map((draft, idx) => {
    const parsed = runParserPipeline({
      ...parserCtx,
      rawText: draft.description,
      forcedType: draft.type,
    });
    const cat = parsed.categoryId ? catById.get(parsed.categoryId) : null;
    const dup = dupMatches[idx];

    return {
      key: `imp_${idx}_${draft.occurredAt}_${draft.amountMinor}`,
      occurredAt: draft.occurredAt,
      type: draft.type,
      amountMinor: draft.amountMinor,
      accountId,
      categoryId: parsed.categoryId,
      categoryName: cat?.name ?? parsed.categoryName ?? null,
      categoryColor: cat?.color ?? null,
      note: draft.description.slice(0, 200),
      needsReview: parsed.categoryId === null,
      isDuplicate: dup.isDuplicate,
      matchedExistingId: dup.matchedExistingId,
      selected: !dup.isDuplicate,
    };
  });
}

export async function pickStatementCsvFile(): Promise<{ name: string; content: string } | null> {
  const picked = await withWarmResetSuppressed(() =>
    DocumentPicker.getDocumentAsync({
      type: ['text/csv', 'text/comma-separated-values', 'text/plain', '*/*'],
      copyToCacheDirectory: true,
      multiple: false,
    })
  );

  if (picked.canceled || !picked.assets[0]) {
    return null;
  }

  const asset = picked.assets[0];
  const file = new File(asset.uri);
  const content = await file.text();
  return { name: asset.name, content };
}

export async function buildCsvImportPreview(
  rawCsvText: string,
  accountId: string,
  overrideMapping?: CsvColumnMapping
): Promise<CsvImportPreview> {
  await initializeDatabase();
  await getCurrencyConfig().catch(() => undefined);

  const grid = parseCsvGrid(rawCsvText);
  if (grid.length === 0) {
    return {
      grid: [],
      mapping: {
        hasHeader: false,
        dateColumn: 0,
        descriptionColumn: 0,
        debitColumn: null,
        creditColumn: null,
        amountColumn: null,
      },
      candidates: [],
    };
  }

  const mapping = overrideMapping ?? inferCsvColumnMapping(grid[0]);
  const currency = getActiveCurrencyConfig();
  const drafts = parseCsvToDraftRows(grid, mapping, currency.minorDecimals);
  const candidates = await enrichAndDeduplicateDrafts(drafts, accountId);

  return { grid, mapping, candidates };
}

export async function buildPastedTextImportPreview(
  rawText: string,
  accountId: string
): Promise<ImportCandidateItem[]> {
  await initializeDatabase();
  await getCurrencyConfig().catch(() => undefined);

  const currency = getActiveCurrencyConfig();
  const drafts = parsePastedStatementText(rawText, currency.minorDecimals);
  return enrichAndDeduplicateDrafts(drafts, accountId);
}

export async function commitImportCandidates(
  accountId: string,
  items: readonly ImportCandidateItem[]
): Promise<number> {
  const selected = items.filter((item) => item.selected && item.amountMinor > 0);
  if (selected.length === 0) {
    return 0;
  }

  await initializeDatabase();
  const ts = nowMs();

  const rows: NewTransactionRow[] = selected.map((item, idx) => ({
    id: createId(ts + idx),
    type: item.type,
    amountMinor: item.amountMinor,
    accountId,
    toAccountId: null,
    categoryId: item.categoryId,
    note: item.note.trim().slice(0, 200),
    occurredAt: item.occurredAt,
    attachmentUri: null,
    source: 'import',
    recurringId: null,
    needsReview: item.categoryId === null,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  }));

  await insertImportedTransactionsBatch(rows);

  await eventBus.emit('account.updated', { id: accountId });
  await eventBus.emit('budget.updated', { id: '*' });
  await eventBus.emit('transactions.bulkChanged', { reason: 'importer.batchImported' });
  await eventBus.emit('notification.refreshRequested', { reason: 'importer.batchImported' });

  return rows.length;
}
