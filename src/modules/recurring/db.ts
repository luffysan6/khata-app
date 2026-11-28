import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { baseColumns } from '@/core/db/base-tables';
import { accounts } from '@/modules/accounts/db';
import { categories } from '@/modules/categories/db';

export const recurringRules = sqliteTable(
  'recurring_rules',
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
    interval: text('interval', { enum: ['weekly', 'monthly', 'yearly'] }).notNull(),
    nextDue: integer('next_due').notNull(),
    mode: text('mode', { enum: ['auto_post', 'remind_only'] }).notNull().default('remind_only'),
    active: integer('active', { mode: 'boolean' }).notNull().default(true),
  },
  (table) => [index('recurring_rules_next_due_idx').on(table.active, table.nextDue)]
);

export type RecurringRuleRow = typeof recurringRules.$inferSelect;
export type NewRecurringRuleRow = typeof recurringRules.$inferInsert;
