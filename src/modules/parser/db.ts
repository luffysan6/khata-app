import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { baseColumns } from '@/core/db/base-tables';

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

export type KeywordRuleRow = typeof keywordRules.$inferSelect;
export type NewKeywordRuleRow = typeof keywordRules.$inferInsert;
