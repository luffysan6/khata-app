import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { baseColumns } from '@/core/db/base-tables';

export const categories = sqliteTable(
  'categories',
  {
    ...baseColumns,
    name: text('name').notNull(),
    kind: text('kind', { enum: ['expense', 'income'] }).notNull(),
    icon: text('icon').notNull(),
    color: text('color').notNull(),
    sort: integer('sort').notNull().default(0),
    archived: integer('archived', { mode: 'boolean' }).notNull().default(false),
  },
  (table) => [index('categories_kind_sort_idx').on(table.kind, table.sort)]
);

export type CategoryRow = typeof categories.$inferSelect;
export type NewCategoryRow = typeof categories.$inferInsert;
