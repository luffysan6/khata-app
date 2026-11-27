import { and, desc, eq, gte, isNotNull, isNull, lte, ne, sql, type SQL } from 'drizzle-orm';

import { categories, db, tags, transactionSplits, transactionTags, transactions } from '@/core';
import type { TopNoteItem } from './calculations';

function buildReimbursableExclusionCondition(excludeReimbursable: boolean): SQL | null {
  if (!excludeReimbursable) {
    return null;
  }
  return sql`not exists (select 1 from ${transactionTags} tt inner join ${tags} tg on tg.id = tt.tag_id where tt.transaction_id = ${transactions.id} and tt.deleted_at is null and tg.deleted_at is null and tg.reimbursable = 1)`;
}

export interface CategoryComparisonRow {
  categoryId: string | null;
  categoryName: string;
  categoryColor: string | null;
  currentMinor: number;
  previousMinor: number;
}

export async function getCategorySpendComparison(
  curStart: number,
  curEnd: number,
  prevStart: number,
  prevEnd: number,
  excludeReimbursable: boolean
): Promise<CategoryComparisonRow[]> {
  const conditions: SQL[] = [
    isNull(transactions.deletedAt),
    eq(transactions.type, 'expense'),
    gte(transactions.occurredAt, prevStart),
    lte(transactions.occurredAt, curEnd),
  ];
  const reimbursableCond = buildReimbursableExclusionCondition(excludeReimbursable);
  if (reimbursableCond) {
    conditions.push(reimbursableCond);
  }

  const [unsplitRows, splitRows] = await Promise.all([
    db
      .select({
        categoryId: transactions.categoryId,
        categoryName: categories.name,
        categoryColor: categories.color,
        currentMinor: sql<number>`coalesce(sum(case when ${transactions.occurredAt} >= ${curStart} and ${transactions.occurredAt} <= ${curEnd} then ${transactions.amountMinor} else 0 end), 0)`,
        previousMinor: sql<number>`coalesce(sum(case when ${transactions.occurredAt} >= ${prevStart} and ${transactions.occurredAt} <= ${prevEnd} then ${transactions.amountMinor} else 0 end), 0)`,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(
        and(
          ...conditions,
          sql`not exists (select 1 from ${transactionSplits} ts where ts.transaction_id = ${transactions.id} and ts.deleted_at is null)`
        )
      )
      .groupBy(transactions.categoryId),
    db
      .select({
        categoryId: transactionSplits.categoryId,
        categoryName: categories.name,
        categoryColor: categories.color,
        currentMinor: sql<number>`coalesce(sum(case when ${transactions.occurredAt} >= ${curStart} and ${transactions.occurredAt} <= ${curEnd} then ${transactionSplits.amountMinor} else 0 end), 0)`,
        previousMinor: sql<number>`coalesce(sum(case when ${transactions.occurredAt} >= ${prevStart} and ${transactions.occurredAt} <= ${prevEnd} then ${transactionSplits.amountMinor} else 0 end), 0)`,
      })
      .from(transactionSplits)
      .innerJoin(transactions, eq(transactionSplits.transactionId, transactions.id))
      .leftJoin(categories, eq(transactionSplits.categoryId, categories.id))
      .where(and(isNull(transactionSplits.deletedAt), ...conditions))
      .groupBy(transactionSplits.categoryId),
  ]);

  const byKey = new Map<string, CategoryComparisonRow>();
  for (const row of [...unsplitRows, ...splitRows]) {
    const key = row.categoryId ?? '__uncategorized__';
    const cur = Number(row.currentMinor) || 0;
    const prev = Number(row.previousMinor) || 0;
    const existing = byKey.get(key);
    if (existing) {
      existing.currentMinor += cur;
      existing.previousMinor += prev;
    } else {
      byKey.set(key, {
        categoryId: row.categoryId,
        categoryName: row.categoryName ?? 'Uncategorized',
        categoryColor: row.categoryColor ?? null,
        currentMinor: cur,
        previousMinor: prev,
      });
    }
  }

  return Array.from(byKey.values()).filter((r) => r.currentMinor > 0 || r.previousMinor > 0);
}

export async function getRecurringVsDiscretionaryTotals(
  monthStart: number,
  monthEnd: number,
  excludeReimbursable: boolean
): Promise<{ recurringMinor: number; discretionaryMinor: number }> {
  const conditions: SQL[] = [
    isNull(transactions.deletedAt),
    eq(transactions.type, 'expense'),
    gte(transactions.occurredAt, monthStart),
    lte(transactions.occurredAt, monthEnd),
  ];
  const reimbursableCond = buildReimbursableExclusionCondition(excludeReimbursable);
  if (reimbursableCond) {
    conditions.push(reimbursableCond);
  }

  const rows = await db
    .select({
      recurringMinor: sql<number>`coalesce(sum(case when ${transactions.recurringId} is not null then ${transactions.amountMinor} else 0 end), 0)`,
      discretionaryMinor: sql<number>`coalesce(sum(case when ${transactions.recurringId} is null then ${transactions.amountMinor} else 0 end), 0)`,
    })
    .from(transactions)
    .where(and(...conditions));

  return {
    recurringMinor: Number(rows[0]?.recurringMinor ?? 0) || 0,
    discretionaryMinor: Number(rows[0]?.discretionaryMinor ?? 0) || 0,
  };
}

export async function getTopExpenseNotes(
  monthStart: number,
  monthEnd: number,
  excludeReimbursable: boolean,
  limit: number = 5
): Promise<TopNoteItem[]> {
  const trimmedLowerNote = sql<string>`lower(trim(${transactions.note}))`;
  const conditions: SQL[] = [
    isNull(transactions.deletedAt),
    eq(transactions.type, 'expense'),
    gte(transactions.occurredAt, monthStart),
    lte(transactions.occurredAt, monthEnd),
    isNotNull(transactions.note),
    ne(sql`trim(${transactions.note})`, ''),
  ];
  const reimbursableCond = buildReimbursableExclusionCondition(excludeReimbursable);
  if (reimbursableCond) {
    conditions.push(reimbursableCond);
  }

  const totalMinorExpr = sql<number>`coalesce(sum(${transactions.amountMinor}), 0)`;

  const rows = await db
    .select({
      note: sql<string>`min(trim(${transactions.note}))`,
      count: sql<number>`count(*)`,
      totalMinor: totalMinorExpr,
    })
    .from(transactions)
    .where(and(...conditions))
    .groupBy(trimmedLowerNote)
    .orderBy(desc(totalMinorExpr))
    .limit(limit);

  return rows.map((row) => ({
    note: row.note,
    count: Number(row.count) || 0,
    totalMinor: Number(row.totalMinor) || 0,
  }));
}

export interface MonthBucketBounds {
  monthMs: number;
  startMs: number;
  endMs: number;
}

export async function getCashflowForMonths(
  buckets: readonly MonthBucketBounds[],
  excludeReimbursable: boolean
): Promise<Array<{ incomeMinor: number; expenseMinor: number }>> {
  if (buckets.length === 0) {
    return [];
  }

  const minStart = buckets[0].startMs;
  const maxEnd = buckets[buckets.length - 1].endMs;

  const conditions: SQL[] = [
    isNull(transactions.deletedAt),
    gte(transactions.occurredAt, minStart),
    lte(transactions.occurredAt, maxEnd),
  ];
  const reimbursableCond = buildReimbursableExclusionCondition(excludeReimbursable);
  if (reimbursableCond) {
    conditions.push(reimbursableCond);
  }

  const selectFields: Record<string, SQL<number>> = {};
  buckets.forEach((b, idx) => {
    selectFields[`inc_${idx}`] =
      sql<number>`coalesce(sum(case when ${transactions.type} = 'income' and ${transactions.occurredAt} >= ${b.startMs} and ${transactions.occurredAt} <= ${b.endMs} then ${transactions.amountMinor} else 0 end), 0)`;
    selectFields[`exp_${idx}`] =
      sql<number>`coalesce(sum(case when ${transactions.type} = 'expense' and ${transactions.occurredAt} >= ${b.startMs} and ${transactions.occurredAt} <= ${b.endMs} then ${transactions.amountMinor} else 0 end), 0)`;
  });

  const rows = await db.select(selectFields).from(transactions).where(and(...conditions));
  const row = (rows[0] ?? {}) as Record<string, unknown>;

  return buckets.map((_, idx) => ({
    incomeMinor: Number(row[`inc_${idx}`] ?? 0) || 0,
    expenseMinor: Number(row[`exp_${idx}`] ?? 0) || 0,
  }));
}
