import { createId, eventBus, initializeDatabase, nowMs } from '@/core';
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
