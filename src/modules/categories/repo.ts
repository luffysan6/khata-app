import { and, asc, eq, isNull, sql } from 'drizzle-orm';

import { categories, db, transactions, type CategoryRow, type NewCategoryRow } from '@/core';
import type { CategoryKind } from './schema';

export async function listActiveCategories(kind?: CategoryKind): Promise<CategoryRow[]> {
  const conditions = [isNull(categories.deletedAt), eq(categories.archived, false)];
  if (kind) {
    conditions.push(eq(categories.kind, kind));
  }

  return db
    .select()
    .from(categories)
    .where(and(...conditions))
    .orderBy(asc(categories.sort), asc(categories.name));
}

export async function listAllCategories(
  kind: CategoryKind,
  includeArchived: boolean
): Promise<CategoryRow[]> {
  const conditions = [isNull(categories.deletedAt), eq(categories.kind, kind)];
  if (!includeArchived) {
    conditions.push(eq(categories.archived, false));
  }

  return db
    .select()
    .from(categories)
    .where(and(...conditions))
    .orderBy(asc(categories.archived), asc(categories.sort), asc(categories.name));
}

/**
 * Lists active categories of the given kind ordered by transaction usage frequency DESC,
 * falling back to configured sort order.
 */
export async function listCategoriesMostUsedFirst(kind: CategoryKind): Promise<CategoryRow[]> {
  const usageRows = await db
    .select({
      categoryId: transactions.categoryId,
      usageCount: sql<number>`count(*)`,
    })
    .from(transactions)
    .where(isNull(transactions.deletedAt))
    .groupBy(transactions.categoryId);

  const countByCategory = new Map<string, number>();
  for (const row of usageRows) {
    if (row.categoryId) {
      countByCategory.set(row.categoryId, Number(row.usageCount) || 0);
    }
  }

  const all = await listActiveCategories(kind);
  return all.sort((a, b) => {
    const diff = (countByCategory.get(b.id) ?? 0) - (countByCategory.get(a.id) ?? 0);
    if (diff !== 0) {
      return diff;
    }
    return a.sort - b.sort;
  });
}

export async function findCategoryById(id: string): Promise<CategoryRow | null> {
  const rows = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, id), isNull(categories.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getNextCategorySort(): Promise<number> {
  const rows = await db
    .select({ maxSort: sql<number>`coalesce(max(${categories.sort}), 0)` })
    .from(categories)
    .where(isNull(categories.deletedAt));
  return Number(rows[0]?.maxSort ?? 0) + 1;
}

export async function insertCategoryRow(row: NewCategoryRow): Promise<void> {
  await db.insert(categories).values(row);
}

export async function updateCategoryRow(
  id: string,
  patch: Partial<NewCategoryRow>
): Promise<void> {
  await db
    .update(categories)
    .set(patch)
    .where(and(eq(categories.id, id), isNull(categories.deletedAt)));
}
