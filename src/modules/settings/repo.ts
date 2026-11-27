import { and, eq, isNull } from 'drizzle-orm';

import { createId, db, nowMs, settings } from '@/core';

export async function getRawSetting(key: string): Promise<string | null> {
  const rows = await db
    .select({ valueJson: settings.valueJson })
    .from(settings)
    .where(and(eq(settings.key, key), isNull(settings.deletedAt)))
    .limit(1);

  return rows[0]?.valueJson ?? null;
}

export async function upsertRawSetting(key: string, valueJson: string): Promise<void> {
  const ts = nowMs();
  const existing = await db
    .select({ id: settings.id })
    .from(settings)
    .where(eq(settings.key, key))
    .limit(1);

  if (existing[0]) {
    await db
      .update(settings)
      .set({ valueJson, updatedAt: ts, deletedAt: null })
      .where(eq(settings.id, existing[0].id));
    return;
  }

  await db.insert(settings).values({
    id: createId(ts),
    key,
    valueJson,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  });
}
