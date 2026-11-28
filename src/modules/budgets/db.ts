import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { baseColumns } from '@/core/db/base-tables';
import { categories } from '@/modules/categories/db';

export const budgets = sqliteTable(
  'budgets',
  {
    ...baseColumns,
    categoryId: text('category_id')
      .notNull()
      .references(() => categories.id),
    amountMinor: integer('amount_minor').notNull(),
    period: text('period', { enum: ['monthly'] }).notNull().default('monthly'),
    rollover: integer('rollover', { mode: 'boolean' }).notNull().default(false),
  },
  (table) => [index('budgets_category_idx').on(table.categoryId)]
);

export type BudgetRow = typeof budgets.$inferSelect;
export type NewBudgetRow = typeof budgets.$inferInsert;
