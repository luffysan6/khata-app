import { z } from 'zod';

export { accounts, type AccountRow } from '@/core/db/schema';

export const accountTypeSchema = z.enum(['cash', 'bank', 'upi', 'card']);
export type AccountType = z.infer<typeof accountTypeSchema>;

export const upsertAccountInputSchema = z.object({
  name: z.string().trim().min(1, 'Account name is required').max(40, 'Name too long'),
  type: accountTypeSchema,
  openingBalanceMinor: z.number().int(),
});

export type UpsertAccountInput = z.infer<typeof upsertAccountInputSchema>;

export interface AccountWithBalance {
  id: string;
  name: string;
  type: AccountType;
  openingBalanceMinor: number;
  balanceMinor: number;
  archived: boolean;
  sort: number;
}
