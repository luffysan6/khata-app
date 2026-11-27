import { and, desc, eq, gte, isNotNull, isNull, lt, lte, or, sql, type SQL } from 'drizzle-orm';
import { alias } from 'drizzle-orm/sqlite-core';

import {
  accounts,
  buildFtsMatchQuery,
  categories,
  db,
  isTransactionsFtsEnabled,
  tags,
  transactionSplits,
  transactionTags,
  transactions,
  type NewTransactionRow,
  type TransactionRow,
} from '@/core';
import type {
  DeletedTransactionItem,
  LedgerFilter,
  LedgerTransactionItem,
  MonthSummary,
  SearchTransactionsFilter,
  SearchTransactionsResult,
} from './schema';

export async function insertTransaction(row: NewTransactionRow): Promise<void> {
  await db.insert(transactions).values(row);
}

export async function updateTransactionRow(
  id: string,
  patch: Partial<NewTransactionRow>
): Promise<void> {
  await db
    .update(transactions)
    .set(patch)
    .where(and(eq(transactions.id, id), isNull(transactions.deletedAt)));
}

export async function softDeleteTransactionRow(id: string, ts: number): Promise<void> {
  await db
    .update(transactions)
    .set({ deletedAt: ts, updatedAt: ts })
    .where(and(eq(transactions.id, id), isNull(transactions.deletedAt)));
}

export async function findTransactionById(id: string): Promise<TransactionRow | null> {
  const rows = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), isNull(transactions.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function findLastUsedAccountId(): Promise<string | null> {
  const rows = await db
    .select({ accountId: transactions.accountId })
    .from(transactions)
    .where(isNull(transactions.deletedAt))
    .orderBy(desc(transactions.occurredAt), desc(transactions.createdAt))
    .limit(1);
  return rows[0]?.accountId ?? null;
}

export async function listTransactionsForMonth(
  monthStartMs: number,
  monthEndMs: number,
  filter: LedgerFilter = {}
): Promise<LedgerTransactionItem[]> {
  const conditions = [
    isNull(transactions.deletedAt),
    gte(transactions.occurredAt, monthStartMs),
    lte(transactions.occurredAt, monthEndMs),
  ];

  if (filter.accountId) {
    const accountCondition = or(
      eq(transactions.accountId, filter.accountId),
      eq(transactions.toAccountId, filter.accountId)
    );
    if (accountCondition) {
      conditions.push(accountCondition);
    }
  }

  if (filter.categoryId) {
    const catCond = or(
      eq(transactions.categoryId, filter.categoryId),
      sql`exists (select 1 from ${transactionSplits} ts where ts.transaction_id = ${transactions.id} and ts.category_id = ${filter.categoryId} and ts.deleted_at is null)`
    );
    if (catCond) {
      conditions.push(catCond);
    }
  }

  if (filter.needsReviewOnly) {
    conditions.push(eq(transactions.needsReview, true));
  }

  if (filter.tagId) {
    conditions.push(
      sql`exists (select 1 from ${transactionTags} where ${transactionTags.transactionId} = ${transactions.id} and ${transactionTags.tagId} = ${filter.tagId} and ${transactionTags.deletedAt} is null)`
    );
  }

  if (filter.excludeReimbursable) {
    conditions.push(
      sql`not exists (select 1 from ${transactionTags} tt inner join ${tags} tg on tg.id = tt.tag_id where tt.transaction_id = ${transactions.id} and tt.deleted_at is null and tg.deleted_at is null and tg.reimbursable = 1)`
    );
  }

  const toAccount = alias(accounts, 'to_account');

  const rows = await db
    .select({
      id: transactions.id,
      type: transactions.type,
      amountMinor: transactions.amountMinor,
      accountId: transactions.accountId,
      accountName: accounts.name,
      toAccountId: transactions.toAccountId,
      toAccountName: toAccount.name,
      categoryId: transactions.categoryId,
      categoryName: categories.name,
      categoryColor: categories.color,
      note: transactions.note,
      occurredAt: transactions.occurredAt,
      attachmentUri: transactions.attachmentUri,
      source: transactions.source,
      needsReview: transactions.needsReview,
    })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(toAccount, eq(transactions.toAccountId, toAccount.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(desc(transactions.occurredAt), desc(transactions.createdAt));

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    amountMinor: row.amountMinor,
    accountId: row.accountId,
    accountName: row.accountName ?? 'Account',
    toAccountId: row.toAccountId,
    toAccountName: row.toAccountId ? (row.toAccountName ?? 'Account') : null,
    categoryId: row.categoryId,
    categoryName: row.categoryName ?? null,
    categoryColor: row.categoryColor ?? null,
    note: row.note,
    occurredAt: row.occurredAt,
    attachmentUri: row.attachmentUri ?? null,
    source: row.source,
    needsReview: row.needsReview,
  }));
}

export async function getMonthTotals(
  monthStartMs: number,
  monthEndMs: number
): Promise<MonthSummary> {
  const rows = await db
    .select({
      type: transactions.type,
      totalMinor: sql<number>`coalesce(sum(${transactions.amountMinor}), 0)`,
    })
    .from(transactions)
    .where(
      and(
        isNull(transactions.deletedAt),
        gte(transactions.occurredAt, monthStartMs),
        lte(transactions.occurredAt, monthEndMs)
      )
    )
    .groupBy(transactions.type);

  let incomeMinor = 0;
  let expenseMinor = 0;

  for (const row of rows) {
    if (row.type === 'income') {
      incomeMinor = Number(row.totalMinor) || 0;
    } else if (row.type === 'expense') {
      expenseMinor = Number(row.totalMinor) || 0;
    }
  }

  return {
    incomeMinor,
    expenseMinor,
    netMinor: incomeMinor - expenseMinor,
  };
}

export async function countNeedsReviewForMonth(
  monthStartMs: number,
  monthEndMs: number
): Promise<number> {
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(transactions)
    .where(
      and(
        isNull(transactions.deletedAt),
        gte(transactions.occurredAt, monthStartMs),
        lte(transactions.occurredAt, monthEndMs),
        eq(transactions.needsReview, true)
      )
    );

  return Number(rows[0]?.count ?? 0);
}

export async function findDeletedTransactionById(id: string): Promise<TransactionRow | null> {
  const rows = await db
    .select()
    .from(transactions)
    .where(and(eq(transactions.id, id), isNotNull(transactions.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function findAnyTransactionById(id: string): Promise<TransactionRow | null> {
  const rows = await db.select().from(transactions).where(eq(transactions.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function restoreTransactionRow(id: string, ts: number): Promise<void> {
  await db
    .update(transactions)
    .set({ deletedAt: null, updatedAt: ts })
    .where(and(eq(transactions.id, id), isNotNull(transactions.deletedAt)));
}

export async function hardDeleteTransactionRow(id: string): Promise<void> {
  await db.delete(transactions).where(eq(transactions.id, id));
}

export async function listDeletedTransactions(
  sinceDeletedAtMs: number
): Promise<DeletedTransactionItem[]> {
  const toAccount = alias(accounts, 'to_account');

  const rows = await db
    .select({
      id: transactions.id,
      type: transactions.type,
      amountMinor: transactions.amountMinor,
      accountId: transactions.accountId,
      accountName: accounts.name,
      toAccountId: transactions.toAccountId,
      toAccountName: toAccount.name,
      categoryId: transactions.categoryId,
      categoryName: categories.name,
      categoryColor: categories.color,
      note: transactions.note,
      occurredAt: transactions.occurredAt,
      attachmentUri: transactions.attachmentUri,
      source: transactions.source,
      needsReview: transactions.needsReview,
      deletedAt: transactions.deletedAt,
    })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(toAccount, eq(transactions.toAccountId, toAccount.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(
      and(isNotNull(transactions.deletedAt), gte(transactions.deletedAt, sinceDeletedAtMs))
    )
    .orderBy(desc(transactions.deletedAt));

  return rows
    .filter((row): row is typeof row & { deletedAt: number } => row.deletedAt !== null)
    .map((row) => ({
      id: row.id,
      type: row.type,
      amountMinor: row.amountMinor,
      accountId: row.accountId,
      accountName: row.accountName ?? 'Account',
      toAccountId: row.toAccountId,
      toAccountName: row.toAccountId ? (row.toAccountName ?? 'Account') : null,
      categoryId: row.categoryId,
      categoryName: row.categoryName ?? null,
      categoryColor: row.categoryColor ?? null,
      note: row.note,
      occurredAt: row.occurredAt,
      attachmentUri: row.attachmentUri ?? null,
      source: row.source,
      needsReview: row.needsReview,
      deletedAt: row.deletedAt,
    }));
}

export async function listAllDeletedTransactionRows(): Promise<TransactionRow[]> {
  return db.select().from(transactions).where(isNotNull(transactions.deletedAt));
}

export async function listExpiredDeletedTransactionRows(
  beforeMs: number
): Promise<TransactionRow[]> {
  return db
    .select()
    .from(transactions)
    .where(and(isNotNull(transactions.deletedAt), lt(transactions.deletedAt, beforeMs)));
}

export async function hardDeleteAllDeletedTransactions(): Promise<void> {
  await db.delete(transactions).where(isNotNull(transactions.deletedAt));
}

export async function hardDeleteExpiredTransactions(beforeMs: number): Promise<void> {
  await db
    .delete(transactions)
    .where(and(isNotNull(transactions.deletedAt), lt(transactions.deletedAt, beforeMs)));
}

export async function searchTransactions(
  filter: SearchTransactionsFilter,
  dateRange: { startMs: number | null; endMs: number | null }
): Promise<SearchTransactionsResult> {
  const toAccount = alias(accounts, 'to_account');
  const limit = Math.min(Math.max(filter.limit ?? 50, 1), 100);
  const offset = Math.max(filter.offset ?? 0, 0);

  const conditions: SQL[] = [isNull(transactions.deletedAt)];

  if (dateRange.startMs !== null) {
    conditions.push(gte(transactions.occurredAt, dateRange.startMs));
  }
  if (dateRange.endMs !== null) {
    conditions.push(lte(transactions.occurredAt, dateRange.endMs));
  }
  if (filter.type) {
    conditions.push(eq(transactions.type, filter.type));
  }
  if (filter.accountId) {
    const accCond = or(
      eq(transactions.accountId, filter.accountId),
      eq(transactions.toAccountId, filter.accountId)
    );
    if (accCond) {
      conditions.push(accCond);
    }
  }
  if (filter.categoryId) {
    const catCond = or(
      eq(transactions.categoryId, filter.categoryId),
      sql`exists (select 1 from ${transactionSplits} ts where ts.transaction_id = ${transactions.id} and ts.category_id = ${filter.categoryId} and ts.deleted_at is null)`
    );
    if (catCond) {
      conditions.push(catCond);
    }
  }
  if (filter.source) {
    conditions.push(eq(transactions.source, filter.source));
  }
  if (filter.minAmountMinor !== null && filter.minAmountMinor !== undefined) {
    conditions.push(gte(transactions.amountMinor, filter.minAmountMinor));
  }
  if (filter.maxAmountMinor !== null && filter.maxAmountMinor !== undefined) {
    conditions.push(lte(transactions.amountMinor, filter.maxAmountMinor));
  }
  if (filter.hasAttachmentOnly) {
    conditions.push(isNotNull(transactions.attachmentUri));
  }
  if (filter.needsReviewOnly) {
    conditions.push(eq(transactions.needsReview, true));
  }
  if (filter.tagId) {
    conditions.push(
      sql`exists (select 1 from ${transactionTags} where ${transactionTags.transactionId} = ${transactions.id} and ${transactionTags.tagId} = ${filter.tagId} and ${transactionTags.deletedAt} is null)`
    );
  }
  if (filter.excludeReimbursable) {
    conditions.push(
      sql`not exists (select 1 from ${transactionTags} tt inner join ${tags} tg on tg.id = tt.tag_id where tt.transaction_id = ${transactions.id} and tt.deleted_at is null and tg.deleted_at is null and tg.reimbursable = 1)`
    );
  }

  const rawQuery = (filter.query ?? '').trim();
  if (rawQuery.length > 0) {
    const ftsQuery = buildFtsMatchQuery(rawQuery);
    if (ftsQuery && isTransactionsFtsEnabled()) {
      conditions.push(
        sql`${transactions.id} in (select tx_id from transactions_fts where transactions_fts match ${ftsQuery})`
      );
    } else {
      const pattern = `%${rawQuery.toLowerCase()}%`;
      conditions.push(
        sql`(lower(${transactions.note}) like ${pattern} or lower(coalesce(${categories.name}, '')) like ${pattern} or lower(coalesce(${accounts.name}, '')) like ${pattern} or lower(coalesce(${toAccount.name}, '')) like ${pattern})`
      );
    }
  }

  const whereExpr = and(...conditions);

  const [rows, summaryRows] = await Promise.all([
    db
      .select({
        id: transactions.id,
        type: transactions.type,
        amountMinor: transactions.amountMinor,
        accountId: transactions.accountId,
        accountName: accounts.name,
        toAccountId: transactions.toAccountId,
        toAccountName: toAccount.name,
        categoryId: transactions.categoryId,
        categoryName: categories.name,
        categoryColor: categories.color,
        note: transactions.note,
        occurredAt: transactions.occurredAt,
        attachmentUri: transactions.attachmentUri,
        source: transactions.source,
        needsReview: transactions.needsReview,
      })
      .from(transactions)
      .leftJoin(accounts, eq(transactions.accountId, accounts.id))
      .leftJoin(toAccount, eq(transactions.toAccountId, toAccount.id))
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(whereExpr)
      .orderBy(desc(transactions.occurredAt), desc(transactions.createdAt))
      .limit(limit + 1)
      .offset(offset),
    db
      .select({
        totalCount: sql<number>`count(*)`,
        incomeMinor: sql<number>`coalesce(sum(case when ${transactions.type} = 'income' then ${transactions.amountMinor} else 0 end), 0)`,
        expenseMinor: sql<number>`coalesce(sum(case when ${transactions.type} = 'expense' then ${transactions.amountMinor} else 0 end), 0)`,
      })
      .from(transactions)
      .leftJoin(accounts, eq(transactions.accountId, accounts.id))
      .leftJoin(toAccount, eq(transactions.toAccountId, toAccount.id))
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(whereExpr),
  ]);

  const hasMore = rows.length > limit;
  const pageRows = hasMore ? rows.slice(0, limit) : rows;
  const summary = summaryRows[0];
  const incomeMinor = Number(summary?.incomeMinor ?? 0) || 0;
  const expenseMinor = Number(summary?.expenseMinor ?? 0) || 0;

  return {
    items: pageRows.map((row) => ({
      id: row.id,
      type: row.type,
      amountMinor: row.amountMinor,
      accountId: row.accountId,
      accountName: row.accountName ?? 'Account',
      toAccountId: row.toAccountId,
      toAccountName: row.toAccountId ? (row.toAccountName ?? 'Account') : null,
      categoryId: row.categoryId,
      categoryName: row.categoryName ?? null,
      categoryColor: row.categoryColor ?? null,
      note: row.note,
      occurredAt: row.occurredAt,
      attachmentUri: row.attachmentUri ?? null,
      source: row.source,
      needsReview: row.needsReview,
    })),
    totalCount: Number(summary?.totalCount ?? 0) || 0,
    incomeMinor,
    expenseMinor,
    netMinor: incomeMinor - expenseMinor,
    hasMore,
  };
}

export async function listNeedsReviewTransactions(
  limit: number = 100
): Promise<LedgerTransactionItem[]> {
  const toAccount = alias(accounts, 'to_account');

  const rows = await db
    .select({
      id: transactions.id,
      type: transactions.type,
      amountMinor: transactions.amountMinor,
      accountId: transactions.accountId,
      accountName: accounts.name,
      toAccountId: transactions.toAccountId,
      toAccountName: toAccount.name,
      categoryId: transactions.categoryId,
      categoryName: categories.name,
      categoryColor: categories.color,
      note: transactions.note,
      occurredAt: transactions.occurredAt,
      attachmentUri: transactions.attachmentUri,
      source: transactions.source,
      needsReview: transactions.needsReview,
    })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(toAccount, eq(transactions.toAccountId, toAccount.id))
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .where(and(isNull(transactions.deletedAt), eq(transactions.needsReview, true)))
    .orderBy(desc(transactions.occurredAt), desc(transactions.createdAt))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    amountMinor: row.amountMinor,
    accountId: row.accountId,
    accountName: row.accountName ?? 'Account',
    toAccountId: row.toAccountId,
    toAccountName: row.toAccountId ? (row.toAccountName ?? 'Account') : null,
    categoryId: row.categoryId,
    categoryName: row.categoryName ?? null,
    categoryColor: row.categoryColor ?? null,
    note: row.note,
    occurredAt: row.occurredAt,
    attachmentUri: row.attachmentUri ?? null,
    source: row.source,
    needsReview: row.needsReview,
  }));
}
