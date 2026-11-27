import { z } from 'zod';

import { sumMinor } from '@/core/money';

export { transactionSplits, type TransactionSplitRow } from './db';

export const splitDraftItemSchema = z.object({
  categoryId: z.string().min(1).nullable(),
  amountMinor: z.number().int().positive('Each split must be greater than zero'),
  note: z.string().max(120).optional().default(''),
});

export type SplitDraftItem = z.infer<typeof splitDraftItemSchema>;

export interface TransactionSplitItem {
  id: string;
  transactionId: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  amountMinor: number;
  note: string;
  sort: number;
}

export interface TransactionSplitSummary {
  count: number;
  summaryText: string;
}

export type SplitValidationResult =
  | { ok: true; mode: 'clear' }
  | { ok: true; mode: 'split'; items: SplitDraftItem[] }
  | { ok: false; error: string };

/**
 * Validates that splits are either empty (revert to single category) or >=2 items summing strictly to totalAmountMinor.
 */
export function validateSplitsForTotal(
  drafts: readonly SplitDraftItem[],
  totalAmountMinor: number
): SplitValidationResult {
  if (drafts.length === 0) {
    return { ok: true, mode: 'clear' };
  }

  if (drafts.length < 2) {
    return {
      ok: false,
      error: 'Add at least 2 split lines or clear split mode',
    };
  }

  const parsedItems: SplitDraftItem[] = [];
  for (let i = 0; i < drafts.length; i += 1) {
    const parsed = splitDraftItemSchema.safeParse(drafts[i]);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? `Invalid split line #${i + 1}`,
      };
    }
    parsedItems.push(parsed.data);
  }

  const splitSum = sumMinor(parsedItems.map((item) => item.amountMinor));
  if (splitSum !== totalAmountMinor) {
    return {
      ok: false,
      error: `Split sum differs by ${Math.abs(totalAmountMinor - splitSum)} minor units`,
    };
  }

  return { ok: true, mode: 'split', items: parsedItems };
}

export const backupTransactionSplitRowSchema = z.object({
  id: z.string().min(1),
  createdAt: z.number().int(),
  updatedAt: z.number().int(),
  deletedAt: z.number().int().nullable(),
  transactionId: z.string().min(1),
  categoryId: z.string().min(1).nullable(),
  amountMinor: z.number().int().positive(),
  note: z.string(),
  sort: z.number().int().nonnegative(),
});

export function validateTransactionSplitBackupRows(
  rows: unknown[],
  transactionIds: ReadonlySet<string>,
  categoryIds: ReadonlySet<string>
): { ok: true; data: z.infer<typeof backupTransactionSplitRowSchema>[] } | { ok: false; error: string } {
  const validated: z.infer<typeof backupTransactionSplitRowSchema>[] = [];
  for (let i = 0; i < rows.length; i += 1) {
    const parsed = backupTransactionSplitRowSchema.safeParse(rows[i]);
    if (!parsed.success) {
      return { ok: false, error: `Invalid backup split row at index ${i}` };
    }
    if (!transactionIds.has(parsed.data.transactionId)) {
      return {
        ok: false,
        error: `Backup split references missing transaction (${parsed.data.transactionId})`,
      };
    }
    if (parsed.data.categoryId && !categoryIds.has(parsed.data.categoryId)) {
      return {
        ok: false,
        error: `Backup split references missing category (${parsed.data.categoryId})`,
      };
    }
    validated.push(parsed.data);
  }
  return { ok: true, data: validated };
}
