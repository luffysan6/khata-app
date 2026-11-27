import { z } from 'zod';

export { categories, type CategoryRow } from '@/core/db/schema';

export const categoryKindSchema = z.enum(['expense', 'income']);
export type CategoryKind = z.infer<typeof categoryKindSchema>;

export const upsertCategoryInputSchema = z.object({
  name: z.string().trim().min(1, 'Category name is required').max(32, 'Name too long'),
  kind: categoryKindSchema,
  color: z.string().min(4),
});

export type UpsertCategoryInput = z.infer<typeof upsertCategoryInputSchema>;
