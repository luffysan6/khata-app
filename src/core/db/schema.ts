import {
  accounts,
  budgets,
  categories,
  keywordRules,
  recurringRules,
  settings,
  transactions,
} from './base-tables';
import { transactionSplits } from '@/modules/splits/db';
import { tags, transactionTags } from '@/modules/tags/db';

export {
  accounts,
  budgets,
  categories,
  keywordRules,
  recurringRules,
  settings,
  tags,
  transactionSplits,
  transactionTags,
  transactions,
};

export const schema = {
  accounts,
  categories,
  transactions,
  budgets,
  recurringRules,
  keywordRules,
  settings,
  tags,
  transactionTags,
  transactionSplits,
};

export type AccountRow = typeof accounts.$inferSelect;
export type NewAccountRow = typeof accounts.$inferInsert;
export type CategoryRow = typeof categories.$inferSelect;
export type NewCategoryRow = typeof categories.$inferInsert;
export type TransactionRow = typeof transactions.$inferSelect;
export type NewTransactionRow = typeof transactions.$inferInsert;
export type BudgetRow = typeof budgets.$inferSelect;
export type NewBudgetRow = typeof budgets.$inferInsert;
export type RecurringRuleRow = typeof recurringRules.$inferSelect;
export type NewRecurringRuleRow = typeof recurringRules.$inferInsert;
export type KeywordRuleRow = typeof keywordRules.$inferSelect;
export type NewKeywordRuleRow = typeof keywordRules.$inferInsert;
export type SettingRow = typeof settings.$inferSelect;
export type NewSettingRow = typeof settings.$inferInsert;
export type {
  NewTransactionSplitRow,
  TransactionSplitRow,
} from '@/modules/splits/db';
export type {
  NewTagRow,
  NewTransactionTagRow,
  TagRow,
  TransactionTagRow,
} from '@/modules/tags/db';
