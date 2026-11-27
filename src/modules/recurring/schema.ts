import { z } from 'zod';

export { recurringRules, type RecurringRuleRow } from '@/core/db/schema';
import { transactionTypeSchema, type TransactionType } from '@/modules/transactions';

export const recurringIntervalSchema = z.enum(['weekly', 'monthly', 'yearly']);
export type RecurringInterval = z.infer<typeof recurringIntervalSchema>;

export const recurringModeSchema = z.enum(['auto_post', 'remind_only']);
export type RecurringMode = z.infer<typeof recurringModeSchema>;

export const upsertRecurringRuleSchema = z
  .object({
    type: transactionTypeSchema,
    amountMinor: z.number().int().positive('Amount must be greater than zero'),
    accountId: z.string().min(1, 'Account is required'),
    toAccountId: z.string().min(1).nullable().optional(),
    categoryId: z.string().min(1).nullable().optional(),
    note: z.string().max(200).default(''),
    interval: recurringIntervalSchema,
    nextDue: z.number().int(),
    mode: recurringModeSchema,
    active: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    if (val.type === 'transfer') {
      if (!val.toAccountId) {
        ctx.addIssue({
          code: 'custom',
          path: ['toAccountId'],
          message: 'Destination account is required for transfers',
        });
      } else if (val.toAccountId === val.accountId) {
        ctx.addIssue({
          code: 'custom',
          path: ['toAccountId'],
          message: 'Accounts must differ',
        });
      }
    }
  });

export type UpsertRecurringRuleInput = z.infer<typeof upsertRecurringRuleSchema>;

export interface RecurringRuleListItem {
  id: string;
  type: TransactionType;
  amountMinor: number;
  accountId: string;
  accountName: string;
  toAccountId: string | null;
  toAccountName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  note: string;
  interval: RecurringInterval;
  nextDue: number;
  mode: RecurringMode;
  active: boolean;
}
