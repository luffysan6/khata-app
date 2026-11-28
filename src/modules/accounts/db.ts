import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { baseColumns } from '@/core/db/base-tables';

export const accounts = sqliteTable(
  'accounts',
  {
    ...baseColumns,
    name: text('name').notNull(),
    type: text('type', { enum: ['cash', 'bank', 'upi', 'card'] }).notNull(),
    openingBalanceMinor: integer('opening_balance_minor').notNull().default(0),
    archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
    sort: integer('sort').notNull().default(0),
  },
  (table) => [index('accounts_sort_idx').on(table.sort)]
);

export type AccountRow = typeof accounts.$inferSelect;
export type NewAccountRow = typeof accounts.$inferInsert;
