import { count, isNull } from 'drizzle-orm';

import { nowMs } from '../dates';
import { categoryHues } from '../theme';
import { createId } from '../ulid';
import { accounts, categories, type NewAccountRow, type NewCategoryRow } from './schema';
import type { AppDatabase } from './client';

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

export const SEED_ACCOUNTS: ReadonlyArray<{
  name: string;
  type: 'cash' | 'bank' | 'upi' | 'card';
  sort: number;
}> = [
  { name: 'Cash', type: 'cash', sort: 1 },
  { name: 'UPI', type: 'upi', sort: 2 },
];

/**
 * Populates initial categories and default accounts on first launch.
 * Idempotent: skips seeding if any non-deleted rows already exist.
 */
export async function seedIfEmpty(db: AppDatabase): Promise<void> {
  const ts = nowMs();

  const [{ value: categoryCount }] = await db
    .select({ value: count() })
    .from(categories)
    .where(isNull(categories.deletedAt));

  if (categoryCount === 0) {
    const rows: NewCategoryRow[] = SEED_CATEGORIES.map((item) => ({
      id: createId(),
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

  const [{ value: accountCount }] = await db
    .select({ value: count() })
    .from(accounts)
    .where(isNull(accounts.deletedAt));

  if (accountCount === 0) {
    const rows: NewAccountRow[] = SEED_ACCOUNTS.map((item) => ({
      id: createId(),
      name: item.name,
      type: item.type,
      openingBalanceMinor: 0,
      archived: false,
      sort: item.sort,
      createdAt: ts,
      updatedAt: ts,
      deletedAt: null,
    }));
    await db.insert(accounts).values(rows);
  }
}
