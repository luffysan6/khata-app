import { z } from 'zod';

export const BACKUP_VERSION = 1 as const;

const baseRowSchema = {
  id: z.string().min(1),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
  deletedAt: z.number().int().nullable(),
};

export const backupAccountSchema = z.object({
  ...baseRowSchema,
  name: z.string().min(1),
  type: z.enum(['cash', 'bank', 'upi', 'card']),
  openingBalanceMinor: z.number().int(),
  archived: z.boolean(),
  sort: z.number().int(),
});

export const backupCategorySchema = z.object({
  ...baseRowSchema,
  name: z.string().min(1),
  kind: z.enum(['expense', 'income']),
  icon: z.string(),
  color: z.string(),
  sort: z.number().int(),
  archived: z.boolean(),
});

export const backupTransactionSchema = z.object({
  ...baseRowSchema,
  type: z.enum(['expense', 'income', 'transfer']),
  amountMinor: z.number().int().nonnegative(),
  accountId: z.string().min(1),
  toAccountId: z.string().nullable(),
  categoryId: z.string().nullable(),
  note: z.string(),
  occurredAt: z.number().int(),
  attachmentUri: z.string().nullable().optional().default(null),
  source: z.enum(['app', 'notification', 'recurring', 'import']),
  recurringId: z.string().nullable(),
  needsReview: z.boolean(),
});

export const backupBudgetSchema = z.object({
  ...baseRowSchema,
  categoryId: z.string().min(1),
  amountMinor: z.number().int().positive(),
  period: z.literal('monthly'),
  rollover: z.boolean(),
});

export const backupRecurringRuleSchema = z.object({
  ...baseRowSchema,
  type: z.enum(['expense', 'income', 'transfer']),
  amountMinor: z.number().int().positive(),
  accountId: z.string().min(1),
  toAccountId: z.string().nullable(),
  categoryId: z.string().nullable(),
  note: z.string(),
  interval: z.enum(['weekly', 'monthly', 'yearly']),
  nextDue: z.number().int(),
  mode: z.enum(['auto_post', 'remind_only']),
  active: z.boolean(),
});

export const backupKeywordRuleSchema = z.object({
  ...baseRowSchema,
  kind: z.enum(['category', 'intent', 'account']),
  keyword: z.string().min(1),
  target: z.string().min(1),
  hitCount: z.number().int().nonnegative(),
});

export const backupSettingSchema = z.object({
  ...baseRowSchema,
  key: z.string().min(1),
  valueJson: z.string(),
});

export const backupPayloadSchema = z.object({
  version: z.literal(BACKUP_VERSION),
  exportedAt: z.number().int(),
  accounts: z.array(backupAccountSchema),
  categories: z.array(backupCategorySchema),
  transactions: z.array(backupTransactionSchema),
  budgets: z.array(backupBudgetSchema),
  recurringRules: z.array(backupRecurringRuleSchema),
  keywordRules: z.array(backupKeywordRuleSchema),
  settings: z.array(backupSettingSchema),
  moduleTables: z.record(z.string(), z.array(z.unknown())).optional(),
});

export type BackupPayload = z.infer<typeof backupPayloadSchema>;

export interface ImportDryRunSummary {
  version: number;
  exportedAt: number;
  counts: {
    accounts: number;
    categories: number;
    transactions: number;
    budgets: number;
    recurringRules: number;
    keywordRules: number;
    settings: number;
  };
  activeTransactions: number;
  totalIncomeMinor: number;
  totalExpenseMinor: number;
  bundledAttachmentCount?: number;
}
