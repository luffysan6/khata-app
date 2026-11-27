import { differenceInCalendarDays, getDaysInMonth } from 'date-fns';

import { endOfMonthMs, startOfMonthMs } from '@/core/dates';

export interface CategoryTrendItem {
  categoryId: string | null;
  categoryName: string;
  categoryColor: string | null;
  currentMinor: number;
  previousMinor: number;
  deltaMinor: number;
  deltaPct: number | null;
}

export interface BudgetPaceItem {
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  remainingMinor: number;
  daysLeft: number;
  safeDailyMinor: number | null;
  overBudget: boolean;
}

export interface RecurringSplitSummary {
  recurringMinor: number;
  discretionaryMinor: number;
  totalMinor: number;
  recurringPct: number;
}

export interface TopNoteItem {
  note: string;
  count: number;
  totalMinor: number;
}

export interface MonthlyCashflowPoint {
  monthMs: number;
  label: string;
  incomeMinor: number;
  expenseMinor: number;
  netMinor: number;
}

export interface InsightsReport {
  monthMs: number;
  previousMonthLabel: string;
  excludeReimbursable: boolean;
  totalExpenseMinor: number;
  totalIncomeMinor: number;
  categoryTrends: CategoryTrendItem[];
  budgetPace: BudgetPaceItem[];
  recurringSplit: RecurringSplitSummary;
  topNotes: TopNoteItem[];
  cashflow: MonthlyCashflowPoint[];
}

export function computeMoMDeltaPct(currentMinor: number, previousMinor: number): number | null {
  if (previousMinor <= 0) {
    return null;
  }
  return Math.round(((currentMinor - previousMinor) / previousMinor) * 100);
}

export function computeRemainingMonthDays(
  monthMs: number,
  referenceMs: number = Date.now()
): number {
  const monthStart = startOfMonthMs(monthMs);
  const monthEnd = endOfMonthMs(monthMs);
  const currentMonthStart = startOfMonthMs(referenceMs);

  if (monthStart < currentMonthStart) {
    return 0;
  }
  if (monthStart > currentMonthStart) {
    return getDaysInMonth(monthStart);
  }
  return Math.max(1, differenceInCalendarDays(monthEnd, referenceMs) + 1);
}

export function computeSafeDailyPaceMinor(
  remainingMinor: number,
  daysLeft: number
): number | null {
  if (daysLeft <= 0 || remainingMinor <= 0) {
    return null;
  }
  return Math.trunc(remainingMinor / daysLeft);
}

export function computeSharePct(partMinor: number, totalMinor: number): number {
  if (totalMinor <= 0 || partMinor <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((partMinor / totalMinor) * 100));
}
