import { and, asc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';

import {
  categoryHues,
  createId,
  db,
  nowMs,
  tags,
  transactionTags,
  transactions,
  type NewTagRow,
  type TagRow,
  type TransactionTagRow,
} from '@/core';
import { normalizeTagName } from './parser-rule';
import type { TagBadgeItem, TagSummaryItem } from './schema';

const TAG_PALETTE = Object.values(categoryHues);

export async function listActiveTags(): Promise<TagRow[]> {
  return db
    .select()
    .from(tags)
    .where(and(isNull(tags.deletedAt), eq(tags.archived, false)))
    .orderBy(asc(tags.name));
}

export async function listAllTags(includeArchived: boolean): Promise<TagRow[]> {
  const conditions = [isNull(tags.deletedAt)];
  if (!includeArchived) {
    conditions.push(eq(tags.archived, false));
  }
  return db
    .select()
    .from(tags)
    .where(and(...conditions))
    .orderBy(asc(tags.archived), asc(tags.name));
}

export async function listTagSummaries(includeArchived: boolean): Promise<TagSummaryItem[]> {
  const conditions = [isNull(tags.deletedAt)];
  if (!includeArchived) {
    conditions.push(eq(tags.archived, false));
  }

  const rows = await db
    .select({
      id: tags.id,
      name: tags.name,
      color: tags.color,
      reimbursable: tags.reimbursable,
      archived: tags.archived,
      transactionCount: sql<number>`count(distinct case when ${transactions.id} is not null and ${transactions.deletedAt} is null then ${transactions.id} end)`,
      totalExpenseMinor: sql<number>`coalesce(sum(case when ${transactions.deletedAt} is null and ${transactions.type} = 'expense' then ${transactions.amountMinor} else 0 end), 0)`,
    })
    .from(tags)
    .leftJoin(
      transactionTags,
      and(eq(transactionTags.tagId, tags.id), isNull(transactionTags.deletedAt))
    )
    .leftJoin(transactions, eq(transactionTags.transactionId, transactions.id))
    .where(and(...conditions))
    .groupBy(tags.id)
    .orderBy(asc(tags.archived), asc(tags.name));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    color: row.color,
    reimbursable: row.reimbursable,
    archived: row.archived,
    transactionCount: Number(row.transactionCount) || 0,
    totalExpenseMinor: Number(row.totalExpenseMinor) || 0,
  }));
}

export async function findTagById(id: string): Promise<TagRow | null> {
  const rows = await db
    .select()
    .from(tags)
    .where(and(eq(tags.id, id), isNull(tags.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function findDeletedTagById(id: string): Promise<TagRow | null> {
  const rows = await db
    .select()
    .from(tags)
    .where(and(eq(tags.id, id), isNotNull(tags.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function findTagByName(normalizedName: string): Promise<TagRow | null> {
  const rows = await db
    .select()
    .from(tags)
    .where(and(eq(tags.name, normalizedName), isNull(tags.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertTagRow(row: NewTagRow): Promise<void> {
  await db.insert(tags).values(row);
}

export async function updateTagRow(id: string, patch: Partial<NewTagRow>): Promise<void> {
  await db
    .update(tags)
    .set(patch)
    .where(and(eq(tags.id, id), isNull(tags.deletedAt)));
}

export async function softDeleteTagRow(id: string, ts: number): Promise<void> {
  db.transaction((tx) => {
    tx
      .update(tags)
      .set({ deletedAt: ts, updatedAt: ts })
      .where(and(eq(tags.id, id), isNull(tags.deletedAt)))
      .run();
    tx
      .update(transactionTags)
      .set({ deletedAt: ts, updatedAt: ts })
      .where(and(eq(transactionTags.tagId, id), isNull(transactionTags.deletedAt)))
      .run();
  });
}

export async function restoreTagRow(id: string, ts: number): Promise<void> {
  await db
    .update(tags)
    .set({ deletedAt: null, updatedAt: ts })
    .where(and(eq(tags.id, id), isNotNull(tags.deletedAt)));
}

export async function listTagsForTransaction(transactionId: string): Promise<TagBadgeItem[]> {
  return db
    .select({
      id: tags.id,
      name: tags.name,
      color: tags.color,
      reimbursable: tags.reimbursable,
    })
    .from(transactionTags)
    .innerJoin(tags, eq(transactionTags.tagId, tags.id))
    .where(
      and(
        eq(transactionTags.transactionId, transactionId),
        isNull(transactionTags.deletedAt),
        isNull(tags.deletedAt)
      )
    )
    .orderBy(asc(tags.name));
}

export async function listTagsByTransactionIds(
  transactionIds: readonly string[]
): Promise<Map<string, TagBadgeItem[]>> {
  const map = new Map<string, TagBadgeItem[]>();
  if (transactionIds.length === 0) {
    return map;
  }

  const rows = await db
    .select({
      transactionId: transactionTags.transactionId,
      id: tags.id,
      name: tags.name,
      color: tags.color,
      reimbursable: tags.reimbursable,
    })
    .from(transactionTags)
    .innerJoin(tags, eq(transactionTags.tagId, tags.id))
    .where(
      and(
        inArray(transactionTags.transactionId, [...transactionIds]),
        isNull(transactionTags.deletedAt),
        isNull(tags.deletedAt)
      )
    )
    .orderBy(asc(tags.name));

  for (const row of rows) {
    const list = map.get(row.transactionId) ?? [];
    list.push({
      id: row.id,
      name: row.name,
      color: row.color,
      reimbursable: row.reimbursable,
    });
    map.set(row.transactionId, list);
  }

  return map;
}

export async function replaceTransactionTags(
  transactionId: string,
  tagIds: readonly string[]
): Promise<void> {
  const uniqueIds = Array.from(new Set(tagIds.filter((id) => id.length > 0)));
  const ts = nowMs();

  db.transaction((tx) => {
    tx
      .delete(transactionTags)
      .where(eq(transactionTags.transactionId, transactionId))
      .run();

    if (uniqueIds.length > 0) {
      tx.insert(transactionTags)
        .values(
          uniqueIds.map((tagId) => ({
            id: createId(ts),
            transactionId,
            tagId,
            createdAt: ts,
            updatedAt: ts,
            deletedAt: null,
          }))
        )
        .run();
    }
  });
}

export async function ensureAndAttachTagsByNames(
  transactionId: string,
  rawNames: readonly string[]
): Promise<void> {
  const cleanNames = Array.from(
    new Set(rawNames.map(normalizeTagName).filter((n) => n.length > 0))
  );
  if (cleanNames.length === 0) {
    return;
  }

  const ts = nowMs();
  const existingTags = await listAllTags(true);
  const byName = new Map(existingTags.map((t) => [t.name, t]));
  const targetTagIds: string[] = [];

  for (const name of cleanNames) {
    let tag = byName.get(name);
    if (!tag) {
      const color = TAG_PALETTE[byName.size % TAG_PALETTE.length] ?? categoryHues.slate;
      const reimbursable = name === 'reimbursable' || name === 'split';
      const newRow: TagRow = {
        id: createId(ts),
        name,
        color,
        reimbursable,
        archived: false,
        createdAt: ts,
        updatedAt: ts,
        deletedAt: null,
      };
      await insertTagRow(newRow);
      byName.set(name, newRow);
      tag = newRow;
    } else if (tag.archived) {
      await updateTagRow(tag.id, { archived: false, updatedAt: ts });
    }
    targetTagIds.push(tag.id);
  }

  const currentLinks = await db
    .select({ tagId: transactionTags.tagId })
    .from(transactionTags)
    .where(
      and(
        eq(transactionTags.transactionId, transactionId),
        isNull(transactionTags.deletedAt)
      )
    );
  const linkedSet = new Set(currentLinks.map((l) => l.tagId));

  const toInsert = targetTagIds.filter((id) => !linkedSet.has(id));
  if (toInsert.length === 0) {
    return;
  }

  await db.insert(transactionTags).values(
    toInsert.map((tagId) => ({
      id: createId(ts),
      transactionId,
      tagId,
      createdAt: ts,
      updatedAt: ts,
      deletedAt: null,
    }))
  );
}

export async function listAllTagsForBackup(): Promise<TagRow[]> {
  return db.select().from(tags).orderBy(asc(tags.name));
}

export async function listAllTransactionTagsForBackup(): Promise<TransactionTagRow[]> {
  return db.select().from(transactionTags);
}
