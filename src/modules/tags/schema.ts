import { z } from 'zod';

export { tags, transactionTags, type TagRow, type TransactionTagRow } from './db';

export const upsertTagInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Tag name is required')
    .max(32, 'Tag name is too long'),
  color: z.string().min(4),
  reimbursable: z.boolean().default(false),
});

export type UpsertTagInput = z.infer<typeof upsertTagInputSchema>;

export interface TagBadgeItem {
  id: string;
  name: string;
  color: string;
  reimbursable: boolean;
}

export interface TagSummaryItem extends TagBadgeItem {
  archived: boolean;
  transactionCount: number;
  totalExpenseMinor: number;
}

const baseRowSchema = {
  id: z.string().min(1),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
  deletedAt: z.number().int().nullable(),
};

export const backupTagRowSchema = z.object({
  ...baseRowSchema,
  name: z.string().min(1),
  color: z.string().min(1),
  reimbursable: z.boolean(),
  archived: z.boolean(),
});

export const backupTransactionTagRowSchema = z.object({
  ...baseRowSchema,
  transactionId: z.string().min(1),
  tagId: z.string().min(1),
});

export function validateTagBackupRows(
  rows: unknown[]
): { ok: true; data: z.infer<typeof backupTagRowSchema>[] } | { ok: false; error: string } {
  const validated: z.infer<typeof backupTagRowSchema>[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    const parsed = backupTagRowSchema.safeParse(rows[i]);
    if (!parsed.success) {
      return { ok: false, error: `Invalid backup tag row at index ${i}` };
    }
    validated.push(parsed.data);
  }
  return { ok: true, data: validated };
}

export function validateTransactionTagBackupRows(
  rows: unknown[],
  transactionIds: ReadonlySet<string>
): { ok: true; data: z.infer<typeof backupTransactionTagRowSchema>[] } | { ok: false; error: string } {
  const validated: z.infer<typeof backupTransactionTagRowSchema>[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    const parsed = backupTransactionTagRowSchema.safeParse(rows[i]);
    if (!parsed.success) {
      return { ok: false, error: `Invalid backup transactionTag row at index ${i}` };
    }
    if (!transactionIds.has(parsed.data.transactionId)) {
      return {
        ok: false,
        error: `Backup tag link references missing transaction (${parsed.data.transactionId})`,
      };
    }
    validated.push(parsed.data);
  }
  return { ok: true, data: validated };
}
