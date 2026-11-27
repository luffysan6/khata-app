import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { transactions } from '@/core/db/base-tables';

const baseColumns = {
  id: text('id').primaryKey(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  deletedAt: integer('deleted_at'),
};

export const tags = sqliteTable(
  'tags',
  {
    ...baseColumns,
    name: text('name').notNull(),
    color: text('color').notNull().default('#475569'),
    reimbursable: integer('reimbursable', { mode: 'boolean' }).notNull().default(false),
    archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  },
  (table) => [
    index('tags_active_name_idx')
      .on(table.name)
      .where(sql`deleted_at IS NULL`),
  ]
);

export const transactionTags = sqliteTable(
  'transaction_tags',
  {
    ...baseColumns,
    transactionId: text('transaction_id')
      .notNull()
      .references(() => transactions.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => tags.id),
  },
  (table) => [
    index('transaction_tags_active_tx_idx')
      .on(table.transactionId)
      .where(sql`deleted_at IS NULL`),
    index('transaction_tags_active_tag_idx')
      .on(table.tagId)
      .where(sql`deleted_at IS NULL`),
  ]
);

export type TagRow = typeof tags.$inferSelect;
export type NewTagRow = typeof tags.$inferInsert;
export type TransactionTagRow = typeof transactionTags.$inferSelect;
export type NewTransactionTagRow = typeof transactionTags.$inferInsert;
