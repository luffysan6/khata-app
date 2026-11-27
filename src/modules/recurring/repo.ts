import { and, asc, desc, eq, isNotNull, isNull, lte } from 'drizzle-orm';

import {
  accounts,
  categories,
  db,
  recurringRules,
  transactions,
  type NewRecurringRuleRow,
  type RecurringRuleRow,
} from '@/core';
import type { RecurringRuleListItem } from './schema';

export async function listRecurringRulesEnriched(): Promise<RecurringRuleListItem[]> {
  const [ruleRows, accountRows, categoryRows] = await Promise.all([
    db
      .select()
      .from(recurringRules)
      .where(isNull(recurringRules.deletedAt))
      .orderBy(desc(recurringRules.active), asc(recurringRules.nextDue)),
    db.select({ id: accounts.id, name: accounts.name }).from(accounts),
    db
      .select({ id: categories.id, name: categories.name, color: categories.color })
      .from(categories),
  ]);

  const accountMap = new Map(accountRows.map((a) => [a.id, a.name]));
  const categoryMap = new Map(categoryRows.map((c) => [c.id, c]));

  return ruleRows.map((row) => {
    const cat = row.categoryId ? categoryMap.get(row.categoryId) : undefined;
    return {
      id: row.id,
      type: row.type,
      amountMinor: row.amountMinor,
      accountId: row.accountId,
      accountName: accountMap.get(row.accountId) ?? 'Account',
      toAccountId: row.toAccountId,
      toAccountName: row.toAccountId ? (accountMap.get(row.toAccountId) ?? 'Account') : null,
      categoryId: row.categoryId,
      categoryName: cat?.name ?? null,
      categoryColor: cat?.color ?? null,
      note: row.note,
      interval: row.interval,
      nextDue: row.nextDue,
      mode: row.mode,
      active: row.active,
    };
  });
}

export async function listDueAutoPostRules(upToMs: number): Promise<RecurringRuleRow[]> {
  return db
    .select()
    .from(recurringRules)
    .where(
      and(
        isNull(recurringRules.deletedAt),
        eq(recurringRules.active, true),
        eq(recurringRules.mode, 'auto_post'),
        lte(recurringRules.nextDue, upToMs)
      )
    )
    .orderBy(asc(recurringRules.nextDue));
}

export async function listActiveRemindOnlyRules(): Promise<RecurringRuleRow[]> {
  return db
    .select()
    .from(recurringRules)
    .where(
      and(
        isNull(recurringRules.deletedAt),
        eq(recurringRules.active, true),
        eq(recurringRules.mode, 'remind_only')
      )
    );
}

export async function findRecurringRuleById(id: string): Promise<RecurringRuleRow | null> {
  const rows = await db
    .select()
    .from(recurringRules)
    .where(and(eq(recurringRules.id, id), isNull(recurringRules.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function hasRecurringOccurrence(
  recurringId: string,
  occurredAt: number
): Promise<boolean> {
  const rows = await db
    .select({ id: transactions.id })
    .from(transactions)
    .where(
      and(
        isNull(transactions.deletedAt),
        eq(transactions.recurringId, recurringId),
        eq(transactions.occurredAt, occurredAt)
      )
    )
    .limit(1);
  return rows.length > 0;
}

export async function insertRecurringRuleRow(row: NewRecurringRuleRow): Promise<void> {
  await db.insert(recurringRules).values(row);
}

export async function updateRecurringRuleRow(
  id: string,
  patch: Partial<NewRecurringRuleRow>
): Promise<void> {
  await db
    .update(recurringRules)
    .set(patch)
    .where(and(eq(recurringRules.id, id), isNull(recurringRules.deletedAt)));
}

export async function softDeleteRecurringRuleRow(id: string, ts: number): Promise<void> {
  await db
    .update(recurringRules)
    .set({ deletedAt: ts, updatedAt: ts, active: false })
    .where(and(eq(recurringRules.id, id), isNull(recurringRules.deletedAt)));
}

export async function findDeletedRecurringRuleById(
  id: string
): Promise<RecurringRuleRow | null> {
  const rows = await db
    .select()
    .from(recurringRules)
    .where(and(eq(recurringRules.id, id), isNotNull(recurringRules.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function restoreRecurringRuleRow(
  id: string,
  active: boolean,
  ts: number
): Promise<void> {
  await db
    .update(recurringRules)
    .set({ deletedAt: null, active, updatedAt: ts })
    .where(and(eq(recurringRules.id, id), isNotNull(recurringRules.deletedAt)));
}
