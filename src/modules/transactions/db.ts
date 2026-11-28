import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { baseColumns } from '@/core/db/base-tables';
import { accounts } from '@/modules/accounts/db';
import { categories } from '@/modules/categories/db';

export const transactions = sqliteTable(
  'transactions',
  {
    ...baseColumns,
    type: text('type', { enum: ['expense', 'income', 'transfer'] }).notNull(),
    amountMinor: integer('amount_minor').notNull(),
    accountId: text('account_id')
      .notNull()
      .references(() => accounts.id),
    toAccountId: text('to_account_id').references(() => accounts.id),
    categoryId: text('category_id').references(() => categories.id),
    note: text('note').notNull().default(''),
    occurredAt: integer('occurred_at').notNull(),
    attachmentUri: text('attachment_uri'),
    source: text('source', {
      enum: ['app', 'notification', 'recurring', 'import'],
    })
      .notNull()
      .default('app'),
    recurringId: text('recurring_id'),
    needsReview: integer('needs_review', { mode: 'boolean' }).notNull().default(false),
  },
  (table) => [
    index('transactions_occurred_at_idx').on(table.occurredAt),
    index('transactions_account_idx').on(table.accountId),
    index('transactions_category_idx').on(table.categoryId),
    index('transactions_needs_review_idx').on(table.needsReview),
    index('transactions_active_occurred_idx')
      .on(table.occurredAt, table.createdAt)
      .where(sql`deleted_at IS NULL`),
    index('transactions_active_account_idx')
      .on(table.accountId, table.occurredAt)
      .where(sql`deleted_at IS NULL`),
    index('transactions_active_to_account_idx')
      .on(table.toAccountId, table.occurredAt)
      .where(sql`deleted_at IS NULL`),
    index('transactions_active_category_idx')
      .on(table.categoryId, table.occurredAt)
      .where(sql`deleted_at IS NULL`),
    index('transactions_active_recurring_idx')
      .on(table.recurringId, table.occurredAt)
      .where(sql`deleted_at IS NULL`),
    index('transactions_active_needs_review_idx')
      .on(table.occurredAt)
      .where(sql`deleted_at IS NULL AND needs_review = 1`),
  ]
);

export type TransactionRow = typeof transactions.$inferSelect;
export type NewTransactionRow = typeof transactions.$inferInsert;
