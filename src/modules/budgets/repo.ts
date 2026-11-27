import { and, eq, gte, isNotNull, isNull, lte, sql, type SQL } from 'drizzle-orm';

import { budgets, db, transactionSplits, transactions, type BudgetRow, type NewBudgetRow } from '@/core';
import type { MonthRange } from './progress';

export async function listActiveBudgets(): Promise<BudgetRow[]> {
  return db
    .select()
    .from(budgets)
    .where(isNull(budgets.deletedAt));
}

export async function findBudgetByCategoryId(categoryId: string): Promise<BudgetRow | null> {
  const rows = await db
    .select()
    .from(budgets)
    .where(and(eq(budgets.categoryId, categoryId), isNull(budgets.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function findBudgetById(id: string): Promise<BudgetRow | null> {
  const rows = await db
    .select()
    .from(budgets)
    .where(and(eq(budgets.id, id), isNull(budgets.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function insertBudgetRow(row: NewBudgetRow): Promise<void> {
  await db.insert(budgets).values(row);
}

export async function updateBudgetRow(id: string, patch: Partial<NewBudgetRow>): Promise<void> {
  await db
    .update(budgets)
    .set(patch)
    .where(and(eq(budgets.id, id), isNull(budgets.deletedAt)));
}

export async function softDeleteBudgetRow(id: string, ts: number): Promise<void> {
  await db
    .update(budgets)
    .set({ deletedAt: ts, updatedAt: ts })
    .where(and(eq(budgets.id, id), isNull(budgets.deletedAt)));
}

export async function findDeletedBudgetById(id: string): Promise<BudgetRow | null> {
  const rows = await db
    .select()
    .from(budgets)
    .where(and(eq(budgets.id, id), isNotNull(budgets.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function restoreBudgetRow(id: string, ts: number): Promise<void> {
  await db
    .update(budgets)
    .set({ deletedAt: null, updatedAt: ts })
    .where(and(eq(budgets.id, id), isNotNull(budgets.deletedAt)));
}

/**
 * Fetches per-category monthly expense spend across multiple bounded prior months in one SQL query.
 */
export async function getMonthlyExpenseSpendHistoryByCategory(
  monthRanges: readonly MonthRange[]
): Promise<Map<string, number[]>> {
  const result = new Map<string, number[]>();
  if (monthRanges.length === 0) {
    return result;
  }

  const minStart = monthRanges[0].startMs;
  const maxEnd = monthRanges[monthRanges.length - 1].endMs;

  const unsplitFields: Record<string, SQL<number> | typeof transactions.categoryId> = {
    categoryId: transactions.categoryId,
  };
  const splitFields: Record<string, SQL<number> | typeof transactionSplits.categoryId> = {
    categoryId: transactionSplits.categoryId,
  };
  monthRanges.forEach((range, idx) => {
    unsplitFields[`m${idx}`] =
      sql<number>`coalesce(sum(case when ${transactions.occurredAt} >= ${range.startMs} and ${transactions.occurredAt} <= ${range.endMs} then ${transactions.amountMinor} else 0 end), 0)`;
    splitFields[`m${idx}`] =
      sql<number>`coalesce(sum(case when ${transactions.occurredAt} >= ${range.startMs} and ${transactions.occurredAt} <= ${range.endMs} then ${transactionSplits.amountMinor} else 0 end), 0)`;
  });

  const [unsplitRows, splitRows] = await Promise.all([
    db
      .select(unsplitFields)
      .from(transactions)
      .where(
        and(
          isNull(transactions.deletedAt),
          eq(transactions.type, 'expense'),
          gte(transactions.occurredAt, minStart),
          lte(transactions.occurredAt, maxEnd),
          sql`not exists (select 1 from ${transactionSplits} ts where ts.transaction_id = ${transactions.id} and ts.deleted_at is null)`
        )
      )
      .groupBy(transactions.categoryId),
    db
      .select(splitFields)
      .from(transactionSplits)
      .innerJoin(transactions, eq(transactionSplits.transactionId, transactions.id))
      .where(
        and(
          isNull(transactionSplits.deletedAt),
          isNull(transactions.deletedAt),
          eq(transactions.type, 'expense'),
          gte(transactions.occurredAt, minStart),
          lte(transactions.occurredAt, maxEnd)
        )
      )
      .groupBy(transactionSplits.categoryId),
  ]);

  const mergeRows = (rows: Array<Record<string, unknown>>) => {
    for (const row of rows) {
      const rawCat = row.categoryId;
      if (typeof rawCat !== 'string' || !rawCat) {
        continue;
      }
      const existing = result.get(rawCat) ?? Array.from({ length: monthRanges.length }, () => 0);
      for (let idx = 0; idx < monthRanges.length; idx += 1) {
        existing[idx] += Number(row[`m${idx}`]) || 0;
      }
      result.set(rawCat, existing);
    }
  };

  mergeRows(unsplitRows as Array<Record<string, unknown>>);
  mergeRows(splitRows as Array<Record<string, unknown>>);

  return result;
}

export async function getExpenseSpendByCategoryForMonth(
  monthStartMs: number,
  monthEndMs: number
): Promise<Map<string, number>> {
  const [unsplitRows, splitRows] = await Promise.all([
    db
      .select({
        categoryId: transactions.categoryId,
        totalMinor: sql<number>`coalesce(sum(${transactions.amountMinor}), 0)`,
      })
      .from(transactions)
      .where(
        and(
          isNull(transactions.deletedAt),
          eq(transactions.type, 'expense'),
          gte(transactions.occurredAt, monthStartMs),
          lte(transactions.occurredAt, monthEndMs),
          sql`not exists (select 1 from ${transactionSplits} ts where ts.transaction_id = ${transactions.id} and ts.deleted_at is null)`
        )
      )
      .groupBy(transactions.categoryId),
    db
      .select({
        categoryId: transactionSplits.categoryId,
        totalMinor: sql<number>`coalesce(sum(${transactionSplits.amountMinor}), 0)`,
      })
      .from(transactionSplits)
      .innerJoin(transactions, eq(transactionSplits.transactionId, transactions.id))
      .where(
        and(
          isNull(transactionSplits.deletedAt),
          isNull(transactions.deletedAt),
          eq(transactions.type, 'expense'),
          gte(transactions.occurredAt, monthStartMs),
          lte(transactions.occurredAt, monthEndMs)
        )
      )
      .groupBy(transactionSplits.categoryId),
  ]);

  const map = new Map<string, number>();
  for (const row of [...unsplitRows, ...splitRows]) {
    if (row.categoryId) {
      map.set(row.categoryId, (map.get(row.categoryId) ?? 0) + (Number(row.totalMinor) || 0));
    }
  }
  return map;
}
