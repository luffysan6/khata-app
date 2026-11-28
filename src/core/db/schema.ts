import { accounts } from '@/modules/accounts/db';
import { budgets } from '@/modules/budgets/db';
import { categories } from '@/modules/categories/db';
import { keywordRules } from '@/modules/parser/db';
import { recurringRules } from '@/modules/recurring/db';
import { settings } from '@/modules/settings/db';
import { transactionSplits } from '@/modules/splits/db';
import { tags, transactionTags } from '@/modules/tags/db';
import { transactions } from '@/modules/transactions/db';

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

export type { AccountRow, NewAccountRow } from '@/modules/accounts/db';
export type { BudgetRow, NewBudgetRow } from '@/modules/budgets/db';
export type { CategoryRow, NewCategoryRow } from '@/modules/categories/db';
export type { KeywordRuleRow, NewKeywordRuleRow } from '@/modules/parser/db';
export type { NewRecurringRuleRow, RecurringRuleRow } from '@/modules/recurring/db';
export type { NewSettingRow, SettingRow } from '@/modules/settings/db';
export type { NewTransactionSplitRow, TransactionSplitRow } from '@/modules/splits/db';
export type { NewTagRow, NewTransactionTagRow, TagRow, TransactionTagRow } from '@/modules/tags/db';
export type { NewTransactionRow, TransactionRow } from '@/modules/transactions/db';
