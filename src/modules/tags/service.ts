import {
  createId,
  db,
  eventBus,
  initializeDatabase,
  nowMs,
  tags,
  transactionTags,
  type BackupTableContributor,
  type TagRow,
  type TransactionTagRow,
} from '@/core';
import { extractHashtagsFromText, normalizeTagName } from './parser-rule';
import {
  ensureAndAttachTagsByNames,
  findDeletedTagById,
  findTagById,
  findTagByName,
  insertTagRow,
  listActiveTags,
  listAllTagsForBackup,
  listAllTransactionTagsForBackup,
  listTagSummaries,
  listTagsByTransactionIds,
  listTagsForTransaction,
  replaceTransactionTags,
  restoreTagRow,
  softDeleteTagRow,
  updateTagRow,
} from './repo';
import {
  upsertTagInputSchema,
  validateTagBackupRows,
  validateTransactionTagBackupRows,
  type TagBadgeItem,
  type TagSummaryItem,
  type UpsertTagInput,
} from './schema';

export async function getActiveTags(): Promise<TagRow[]> {
  await initializeDatabase();
  return listActiveTags();
}

export async function getTagSummaries(includeArchived = false): Promise<TagSummaryItem[]> {
  await initializeDatabase();
  return listTagSummaries(includeArchived);
}

export async function getTagsForTransaction(transactionId: string): Promise<TagBadgeItem[]> {
  await initializeDatabase();
  return listTagsForTransaction(transactionId);
}

export async function getTagsMapForTransactions(
  transactionIds: readonly string[]
): Promise<Map<string, TagBadgeItem[]>> {
  await initializeDatabase();
  return listTagsByTransactionIds(transactionIds);
}

export async function setTagsForTransaction(
  transactionId: string,
  tagIds: readonly string[]
): Promise<void> {
  await initializeDatabase();
  await replaceTransactionTags(transactionId, tagIds);
  await eventBus.emit('tag.updated', { id: transactionId });
}

export async function attachHashtagsFromNote(
  transactionId: string,
  note: string | undefined
): Promise<void> {
  if (!note) {
    return;
  }
  const names = extractHashtagsFromText(note);
  if (names.length === 0) {
    return;
  }
  await initializeDatabase();
  await ensureAndAttachTagsByNames(transactionId, names);
}

export async function createTag(rawInput: UpsertTagInput): Promise<TagRow> {
  await initializeDatabase();
  const input = upsertTagInputSchema.parse(rawInput);
  const cleanName = normalizeTagName(input.name);
  if (!cleanName) {
    throw new Error('Enter a valid tag name');
  }

  const existing = await findTagByName(cleanName);
  const ts = nowMs();
  if (existing) {
    await updateTagRow(existing.id, {
      color: input.color,
      reimbursable: input.reimbursable,
      archived: false,
      updatedAt: ts,
    });
    await eventBus.emit('tag.updated', { id: existing.id });
    return {
      ...existing,
      color: input.color,
      reimbursable: input.reimbursable,
      archived: false,
      updatedAt: ts,
    };
  }

  const row: TagRow = {
    id: createId(ts),
    name: cleanName,
    color: input.color,
    reimbursable: input.reimbursable,
    archived: false,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  };

  await insertTagRow(row);
  await eventBus.emit('tag.updated', { id: row.id });
  return row;
}

export async function updateTag(
  id: string,
  rawInput: UpsertTagInput
): Promise<TagRow | null> {
  await initializeDatabase();
  const existing = await findTagById(id);
  if (!existing) {
    return null;
  }

  const input = upsertTagInputSchema.parse(rawInput);
  const cleanName = normalizeTagName(input.name);
  if (!cleanName) {
    throw new Error('Enter a valid tag name');
  }

  const duplicate = await findTagByName(cleanName);
  if (duplicate && duplicate.id !== id) {
    throw new Error(`Tag "#${cleanName}" already exists`);
  }

  const ts = nowMs();
  await updateTagRow(id, {
    name: cleanName,
    color: input.color,
    reimbursable: input.reimbursable,
    updatedAt: ts,
  });
  await eventBus.emit('tag.updated', { id });
  return {
    ...existing,
    name: cleanName,
    color: input.color,
    reimbursable: input.reimbursable,
    updatedAt: ts,
  };
}

export async function setTagArchived(id: string, archived: boolean): Promise<boolean> {
  await initializeDatabase();
  const existing = await findTagById(id);
  if (!existing) {
    return false;
  }
  await updateTagRow(id, { archived, updatedAt: nowMs() });
  await eventBus.emit('tag.updated', { id });
  return true;
}

export async function deleteTag(id: string): Promise<boolean> {
  await initializeDatabase();
  const existing = await findTagById(id);
  if (!existing) {
    return false;
  }
  await softDeleteTagRow(id, nowMs());
  await eventBus.emit('tag.updated', { id });
  return true;
}

export async function restoreTag(id: string): Promise<boolean> {
  await initializeDatabase();
  const existing = await findDeletedTagById(id);
  if (!existing) {
    return false;
  }
  await restoreTagRow(id, nowMs());
  await eventBus.emit('tag.updated', { id });
  return true;
}

type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export const tagsBackupContributors: BackupTableContributor[] = [
  {
    key: 'tags',
    order: 1,
    exportRows: () => listAllTagsForBackup(),
    validateRows: (rows) => validateTagBackupRows(rows),
    clearRows: async (tx) => {
      await (tx as DbTx).delete(tags);
    },
    restoreRows: async (tx, rows) => {
      await (tx as DbTx).insert(tags).values(rows as TagRow[]);
    },
  },
  {
    key: 'transactionTags',
    order: 2,
    exportRows: () => listAllTransactionTagsForBackup(),
    validateRows: (rows, coreIds) =>
      validateTransactionTagBackupRows(rows, coreIds.transactionIds),
    clearRows: async (tx) => {
      await (tx as DbTx).delete(transactionTags);
    },
    restoreRows: async (tx, rows) => {
      await (tx as DbTx).insert(transactionTags).values(rows as TransactionTagRow[]);
    },
  },
];
