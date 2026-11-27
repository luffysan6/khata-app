import { sql } from 'drizzle-orm';
import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const baseColumns = {
  id: text('id').primaryKey(),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull(),
  deletedAt: integer('deleted_at'),
};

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

export const keywordRules = sqliteTable(
  'keyword_rules',
  {
    ...baseColumns,
    kind: text('kind', { enum: ['category', 'intent', 'account'] }).notNull(),
    keyword: text('keyword').notNull(),
    target: text('target').notNull(),
    hitCount: integer('hit_count').notNull().default(0),
  },
  (table) => [index('keyword_rules_kind_idx').on(table.kind, table.keyword)]
);

export const settings = sqliteTable(
  'settings',
  {
    ...baseColumns,
    key: text('key').notNull().unique(),
    valueJson: text('value_json').notNull(),
  },
  (table) => [index('settings_key_idx').on(table.key)]
);
