import { addMonths } from 'date-fns';

import { endOfMonthMs, startOfMonthMs } from '@/core/dates';
import { formatMoney } from '@/core/money';

export const MAX_ROLLOVER_LOOKBACK_MONTHS = 12;

export interface MonthRange {
  startMs: number;
  endMs: number;
}

export type BudgetStatus = 'ok' | 'warning' | 'over';

export interface BudgetProgressItem {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  baseLimitMinor: number;
  carryOverMinor: number;
  limitMinor: number;
  spentMinor: number;
  remainingMinor: number;
  ratio: number;
  status: BudgetStatus;
  rollover: boolean;
}

/**
 * Builds chronological month boundaries strictly prior to targetMonthMs,
 * bounded to at most MAX_ROLLOVER_LOOKBACK_MONTHS.
 */
export function buildPriorRolloverRanges(
  earliestCreatedAtMs: number,
  targetMonthMs: number
): MonthRange[] {
  const targetStart = startOfMonthMs(targetMonthMs);
  const createdStart = startOfMonthMs(earliestCreatedAtMs);
  if (createdStart >= targetStart) {
    return [];
  }

  const maxLookbackStart = startOfMonthMs(
    addMonths(new Date(targetStart), -MAX_ROLLOVER_LOOKBACK_MONTHS).getTime()
  );
  const effectiveStart = Math.max(createdStart, maxLookbackStart);

  const ranges: MonthRange[] = [];
  let cursor = effectiveStart;
  while (cursor < targetStart && ranges.length < MAX_ROLLOVER_LOOKBACK_MONTHS) {
    ranges.push({
      startMs: cursor,
      endMs: endOfMonthMs(cursor),
    });
    cursor = startOfMonthMs(addMonths(new Date(cursor), 1).getTime());
  }

  return ranges;
}

/**
 * Computes net cumulative carry-over (surplus minus overspend) across completed months
 * since budget creation within the bounded lookback window.
 */
export function computeBudgetCarryOverMinor(
  baseLimitMinor: number,
  createdAtMs: number,
  targetMonthMs: number,
  priorMonthRanges: readonly MonthRange[],
  spentByBucket: readonly number[]
): number {
  const targetStart = startOfMonthMs(targetMonthMs);
  const createdStart = startOfMonthMs(createdAtMs);
  if (createdStart >= targetStart || priorMonthRanges.length === 0) {
    return 0;
  }

  let carryOver = 0;
  for (let i = 0; i < priorMonthRanges.length; i += 1) {
    const range = priorMonthRanges[i];
    if (range.startMs < createdStart || range.startMs >= targetStart) {
      continue;
    }
    const spent = spentByBucket[i] ?? 0;
    carryOver += baseLimitMinor - spent;
  }

  return carryOver;
}

export function computeBudgetStatus(spentMinor: number, limitMinor: number): {
  ratio: number;
  status: BudgetStatus;
} {
  if (limitMinor <= 0) {
    return { ratio: spentMinor > 0 ? 1 : 0, status: spentMinor > 0 ? 'over' : 'ok' };
  }

  const ratio = spentMinor / limitMinor;
  if (ratio >= 1) {
    return { ratio, status: 'over' };
  }
  if (ratio >= 0.8) {
    return { ratio, status: 'warning' };
  }
  return { ratio, status: 'ok' };
}

export function computeBudgetProgressItem(params: {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  limitMinor: number;
  carryOverMinor?: number;
  spentMinor: number;
  rollover: boolean;
}): BudgetProgressItem {
  const carryOverMinor = params.carryOverMinor ?? 0;
  const effectiveLimitMinor = params.limitMinor + carryOverMinor;
  const { ratio, status } = computeBudgetStatus(params.spentMinor, effectiveLimitMinor);
  return {
    id: params.id,
    categoryId: params.categoryId,
    categoryName: params.categoryName,
    categoryColor: params.categoryColor,
    baseLimitMinor: params.limitMinor,
    carryOverMinor,
    limitMinor: effectiveLimitMinor,
    spentMinor: params.spentMinor,
    remainingMinor: effectiveLimitMinor - params.spentMinor,
    ratio,
    status,
    rollover: params.rollover,
  };
}

/**
 * Picks the budget closest to or over its limit for the ongoing notification summary line.
 */
export function pickMostAtRiskBudget(
  items: readonly BudgetProgressItem[]
): BudgetProgressItem | null {
  if (items.length === 0) {
    return null;
  }

  let best = items[0];
  for (let i = 1; i < items.length; i += 1) {
    const candidate = items[i];
    if (candidate.ratio > best.ratio) {
      best = candidate;
    } else if (candidate.ratio === best.ratio && candidate.spentMinor > best.spentMinor) {
      best = candidate;
    }
  }
  return best;
}

export function formatBudgetNotificationLine(item: BudgetProgressItem): string {
  return `${item.categoryName} ${formatMoney(item.spentMinor)} / ${formatMoney(item.limitMinor)}`;
}
