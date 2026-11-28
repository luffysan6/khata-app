import { count, isNull } from 'drizzle-orm';

import { categoryHues, createId, eventBus, initializeDatabase, nowMs, type AppDatabase } from '@/core';
import { categories, type NewCategoryRow } from './db';
import {
  findCategoryById,
  getNextCategorySort,
  insertCategoryRow,
  listActiveCategories,
  listAllCategories,
  listCategoriesMostUsedFirst,
  updateCategoryRow,
} from './repo';
import {
  upsertCategoryInputSchema,
  type CategoryKind,
  type CategoryRow,
  type UpsertCategoryInput,
} from './schema';

export const SEED_CATEGORIES: ReadonlyArray<{
  name: string;
  kind: 'expense' | 'income';
  icon: string;
  color: string;
  sort: number;
}> = [
  { name: 'Food', kind: 'expense', icon: 'utensils', color: categoryHues.amber, sort: 1 },
  { name: 'Transport', kind: 'expense', icon: 'bus', color: categoryHues.slate, sort: 2 },
  { name: 'Bills', kind: 'expense', icon: 'zap', color: categoryHues.teal, sort: 3 },
  { name: 'Shopping', kind: 'expense', icon: 'shopping-bag', color: categoryHues.indigo, sort: 4 },
  { name: 'Health', kind: 'expense', icon: 'heart-pulse', color: categoryHues.rose, sort: 5 },
  { name: 'Rent', kind: 'expense', icon: 'home', color: categoryHues.olive, sort: 6 },
  { name: 'Fun', kind: 'expense', icon: 'sparkles', color: categoryHues.plum, sort: 7 },
  { name: 'Other', kind: 'expense', icon: 'tag', color: categoryHues.stone, sort: 8 },
  { name: 'Salary', kind: 'income', icon: 'wallet', color: categoryHues.emerald, sort: 9 },
  { name: 'Other income', kind: 'income', icon: 'plus-circle', color: categoryHues.cyan, sort: 10 },
];

export async function seedCategoriesIfEmpty(database: unknown): Promise<void> {
  const db = database as AppDatabase;
  const [{ value }] = await db
    .select({ value: count() })
    .from(categories)
    .where(isNull(categories.deletedAt));

  if (value > 0) {
    return;
  }

  const ts = nowMs();
  const rows: NewCategoryRow[] = SEED_CATEGORIES.map((item) => ({
    id: createId(ts),
    name: item.name,
    kind: item.kind,
    icon: item.icon,
    color: item.color,
    sort: item.sort,
    archived: false,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  }));
  await db.insert(categories).values(rows);
}

export function getActiveCategories(kind?: CategoryKind): Promise<CategoryRow[]> {
  return listActiveCategories(kind);
}

export async function getAllCategories(
  kind: CategoryKind,
  includeArchived: boolean = false
): Promise<CategoryRow[]> {
  await initializeDatabase();
  return listAllCategories(kind, includeArchived);
}

export function getCategoriesMostUsedFirst(kind: CategoryKind): Promise<CategoryRow[]> {
  return listCategoriesMostUsedFirst(kind);
}

export function getCategoryById(id: string): Promise<CategoryRow | null> {
  return findCategoryById(id);
}

export async function createCategory(rawInput: UpsertCategoryInput): Promise<CategoryRow> {
  await initializeDatabase();
  const input = upsertCategoryInputSchema.parse(rawInput);
  const ts = nowMs();
  const sort = await getNextCategorySort();

  const row: CategoryRow = {
    id: createId(ts),
    name: input.name,
    kind: input.kind,
    icon: 'tag',
    color: input.color,
    sort,
    archived: false,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  };

  await insertCategoryRow(row);
  await eventBus.emit('category.updated', { id: row.id });
  return row;
}

export async function updateCategory(
  id: string,
  rawInput: UpsertCategoryInput
): Promise<CategoryRow | null> {
  await initializeDatabase();
  const existing = await findCategoryById(id);
  if (!existing) {
    return null;
  }

  const input = upsertCategoryInputSchema.parse(rawInput);
  const ts = nowMs();

  await updateCategoryRow(id, {
    name: input.name,
    kind: input.kind,
    color: input.color,
    updatedAt: ts,
  });

  await eventBus.emit('category.updated', { id });
  return {
    ...existing,
    name: input.name,
    kind: input.kind,
    color: input.color,
    updatedAt: ts,
  };
}

export async function setCategoryArchived(
  id: string,
  archived: boolean
): Promise<boolean> {
  await initializeDatabase();
  const existing = await findCategoryById(id);
  if (!existing) {
    return false;
  }

  await updateCategoryRow(id, {
    archived,
    updatedAt: nowMs(),
  });
  await eventBus.emit('category.updated', { id });
  return true;
}
