import { index, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import { baseColumns } from '@/core/db/base-tables';

export const settings = sqliteTable(
  'settings',
  {
    ...baseColumns,
    key: text('key').notNull().unique(),
    valueJson: text('value_json').notNull(),
  },
  (table) => [index('settings_key_idx').on(table.key)]
);

export type SettingRow = typeof settings.$inferSelect;
export type NewSettingRow = typeof settings.$inferInsert;
