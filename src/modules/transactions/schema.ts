import { z } from 'zod';

export { transactions, type TransactionRow } from '@/core/db/schema';

export const transactionTypeSchema = z.enum(['expense', 'income', 'transfer']);
export type TransactionType = z.infer<typeof transactionTypeSchema>;

export const transactionSourceSchema = z.enum(['app', 'notification', 'recurring', 'import']);
export type TransactionSource = z.infer<typeof transactionSourceSchema>;

export const createTransactionInputSchema = z
  .object({
    type: transactionTypeSchema,
    amountMinor: z.number().int().positive('Amount must be greater than zero'),
    accountId: z.string().min(1, 'Account is required'),
    toAccountId: z.string().min(1).nullable().optional(),
    categoryId: z.string().min(1).nullable().optional(),
    note: z.string().max(200).optional(),
    occurredAt: z.number().int().optional(),
    attachmentUri: z.string().min(1).nullable().optional(),
    source: transactionSourceSchema.optional(),
    recurringId: z.string().nullable().optional(),
    needsReview: z.boolean().optional(),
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
          message: 'Destination account must differ from source account',
        });
      }
    }
  });

export type CreateTransactionInput = z.infer<typeof createTransactionInputSchema>;

export const updateTransactionInputSchema = z
  .object({
    type: transactionTypeSchema,
    amountMinor: z.number().int().positive('Amount must be greater than zero'),
    accountId: z.string().min(1, 'Account is required'),
    toAccountId: z.string().min(1).nullable().optional(),
    categoryId: z.string().min(1).nullable().optional(),
    note: z.string().max(200),
    occurredAt: z.number().int(),
    attachmentUri: z.string().min(1).nullable().optional(),
    needsReview: z.boolean().optional(),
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
          message: 'Destination account must differ from source account',
        });
      }
    }
  });

export type UpdateTransactionInput = z.infer<typeof updateTransactionInputSchema>;

export interface LedgerTransactionItem {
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
  occurredAt: number;
  attachmentUri: string | null;
  source: TransactionSource;
  needsReview: boolean;
}

export interface MonthSummary {
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
}

export interface LedgerFilter {
  accountId?: string | null;
  categoryId?: string | null;
  tagId?: string | null;
  excludeReimbursable?: boolean;
  needsReviewOnly?: boolean;
}

export interface DeletedTransactionItem extends LedgerTransactionItem {
  deletedAt: number;
}

export type SearchDatePreset =
  | 'all'
  | 'this_month'
  | 'last_30_days'
  | 'last_3_months'
  | 'this_year';

export interface SearchTransactionsFilter {
  query?: string;
  datePreset?: SearchDatePreset;
  type?: TransactionType | null;
  accountId?: string | null;
  categoryId?: string | null;
  tagId?: string | null;
  source?: TransactionSource | null;
  minAmountMinor?: number | null;
  maxAmountMinor?: number | null;
  hasAttachmentOnly?: boolean;
  needsReviewOnly?: boolean;
  excludeReimbursable?: boolean;
  limit?: number;
  offset?: number;
}

export interface SearchTransactionsResult {
  items: LedgerTransactionItem[];
  totalCount: number;
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
  hasMore: boolean;
}
