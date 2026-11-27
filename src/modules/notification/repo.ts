import { and, eq, gte, isNull, sql } from 'drizzle-orm';

import {
  db,
  nowMs,
  startOfDayMs,
  startOfMonthMs,
  transactions,
} from '@/core';

export interface NotificationExpenseTotals {
  todayMinor: number;
  monthMinor: number;
}

export async function getTodayAndMonthExpenseTotals(
  referenceMs: number = nowMs()
): Promise<NotificationExpenseTotals> {
  const todayStart = startOfDayMs(referenceMs);
  const monthStart = startOfMonthMs(referenceMs);
  const windowStart = Math.min(todayStart, monthStart);

  const rows = await db
    .select({
      todayMinor: sql<number>`coalesce(sum(case when ${transactions.occurredAt} >= ${todayStart} then ${transactions.amountMinor} else 0 end), 0)`,
      monthMinor: sql<number>`coalesce(sum(case when ${transactions.occurredAt} >= ${monthStart} then ${transactions.amountMinor} else 0 end), 0)`,
    })
    .from(transactions)
    .where(
      and(
        isNull(transactions.deletedAt),
        eq(transactions.type, 'expense'),
        gte(transactions.occurredAt, windowStart)
      )
    );

  return {
    todayMinor: Number(rows[0]?.todayMinor ?? 0) || 0,
    monthMinor: Number(rows[0]?.monthMinor ?? 0) || 0,
  };
}
