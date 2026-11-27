import { z } from 'zod';

export { budgets, type BudgetRow } from '@/core/db/schema';

export const upsertBudgetInputSchema = z.object({
  categoryId: z.string().min(1, 'Category is required'),
  amountMinor: z.number().int().positive('Budget limit must be greater than zero'),
  rollover: z.boolean().default(false),
});

export type UpsertBudgetInput = z.infer<typeof upsertBudgetInputSchema>;
