import { and, desc, eq, isNull } from 'drizzle-orm';

import { createId, db, keywordRules, nowMs, type KeywordRuleRow } from '@/core';
import type { ParserKeywordRuleItem } from './types';

export async function listActiveKeywordRules(): Promise<ParserKeywordRuleItem[]> {
  return db
    .select({
      kind: keywordRules.kind,
      keyword: keywordRules.keyword,
      target: keywordRules.target,
      hitCount: keywordRules.hitCount,
    })
    .from(keywordRules)
    .where(isNull(keywordRules.deletedAt))
    .orderBy(desc(keywordRules.hitCount));
}

export async function listAllKeywordRuleRows(): Promise<KeywordRuleRow[]> {
  return db
    .select()
    .from(keywordRules)
    .where(isNull(keywordRules.deletedAt))
    .orderBy(desc(keywordRules.hitCount), desc(keywordRules.updatedAt));
}

export async function insertKeywordRule(
  kind: 'category' | 'intent' | 'account',
  keyword: string,
  target: string
): Promise<KeywordRuleRow> {
  const ts = nowMs();
  const normalized = keyword.trim().toLowerCase().replace(/^@/, '');

  const existing = await db
    .select()
    .from(keywordRules)
    .where(
      and(
        eq(keywordRules.kind, kind),
        eq(keywordRules.keyword, normalized),
        eq(keywordRules.target, target),
        isNull(keywordRules.deletedAt)
      )
    )
    .limit(1);

  if (existing[0]) {
    return existing[0];
  }

  const row: KeywordRuleRow = {
    id: createId(ts),
    kind,
    keyword: normalized,
    target,
    hitCount: 0,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  };

  await db.insert(keywordRules).values(row);
  return row;
}

export async function softDeleteKeywordRule(id: string): Promise<void> {
  const ts = nowMs();
  await db
    .update(keywordRules)
    .set({ deletedAt: ts, updatedAt: ts })
    .where(and(eq(keywordRules.id, id), isNull(keywordRules.deletedAt)));
}

export async function upsertCategoryKeywordHit(
  keyword: string,
  categoryId: string
): Promise<void> {
  const normalized = keyword.trim().toLowerCase();
  if (!normalized) {
    return;
  }

  const ts = nowMs();
  const existing = await db
    .select()
    .from(keywordRules)
    .where(
      and(
        eq(keywordRules.kind, 'category'),
        eq(keywordRules.keyword, normalized),
        eq(keywordRules.target, categoryId),
        isNull(keywordRules.deletedAt)
      )
    )
    .limit(1);

  if (existing[0]) {
    await db
      .update(keywordRules)
      .set({
        hitCount: existing[0].hitCount + 1,
        updatedAt: ts,
      })
      .where(eq(keywordRules.id, existing[0].id));
    return;
  }

  await db.insert(keywordRules).values({
    id: createId(ts),
    kind: 'category',
    keyword: normalized,
    target: categoryId,
    hitCount: 1,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  });
}
