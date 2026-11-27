import { startOfDay, startOfYear, subDays, subMonths } from 'date-fns';

import { endOfDayMs, startOfMonthMs } from '@/core/dates';
import type { SearchDatePreset } from './schema';

/**
 * Resolves a preset search date range into UTC epoch ms bounds.
 */
export function resolveSearchDateRange(
  preset: SearchDatePreset,
  referenceMs: number = Date.now()
): { startMs: number | null; endMs: number | null } {
  if (preset === 'all') {
    return { startMs: null, endMs: null };
  }

  const endMs = endOfDayMs(referenceMs);
  if (preset === 'this_month') {
    return { startMs: startOfMonthMs(referenceMs), endMs };
  }
  if (preset === 'last_30_days') {
    return { startMs: startOfDay(subDays(referenceMs, 29)).getTime(), endMs };
  }
  if (preset === 'last_3_months') {
    return { startMs: startOfMonthMs(subMonths(referenceMs, 2).getTime()), endMs };
  }
  return { startMs: startOfYear(referenceMs).getTime(), endMs };
}
