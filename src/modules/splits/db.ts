import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { categories, transactions } from '@/core/db/base-tables';

const baseColumns = {
  id: text('id').primaryKey(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  deletedAt: integer('deleted_at'),
};

export const transactionSplits = sqliteTable(
  'transaction_splits',
  {
    ...baseColumns,
    transactionId: text('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    categoryId: text('category_id').references(() => categories.id),
    amountMinor: integer('amount_minor').notNull(),
    note: text('note').notNull().default(''),
    sort: integer('sort').notNull().default(0),
  },
  (table) => [
    index('transaction_splits_active_tx_idx')
      .on(table.transactionId, table.sort)
      .where(sql`deleted_at IS NULL`),
    index('transaction_splits_active_cat_idx')
      .on(table.categoryId)
      .where(sql`deleted_at IS NULL`),
  ]
);

export type TransactionSplitRow = typeof transactionSplits.$inferSelect;
export type NewTransactionSplitRow = typeof transactionSplits.$inferInsert;
