import { format, subMonths } from 'date-fns';

import { endOfMonthMs, initializeDatabase, nowMs, startOfMonthMs } from '@/core';
import { getMonthlyBudgetsOverview } from '@/modules/budgets';
import {
  computeMoMDeltaPct,
  computeRemainingMonthDays,
  computeSafeDailyPaceMinor,
  computeSharePct,
  type BudgetPaceItem,
  type CategoryTrendItem,
  type InsightsReport,
  type MonthlyCashflowPoint,
} from './calculations';
import {
  getCashflowForMonths,
  getCategorySpendComparison,
  getRecurringVsDiscretionaryTotals,
  getTopExpenseNotes,
  type MonthBucketBounds,
} from './repo';

export async function getMonthlyInsightsReport(
  monthEpochMs: number = nowMs(),
  excludeReimbursable: boolean = false
): Promise<InsightsReport> {
  await initializeDatabase();

  const curStart = startOfMonthMs(monthEpochMs);
  const curEnd = endOfMonthMs(monthEpochMs);
  const prevMonthDate = subMonths(new Date(curStart), 1);
  const prevStart = startOfMonthMs(prevMonthDate.getTime());
  const prevEnd = endOfMonthMs(prevMonthDate.getTime());

  const buckets: MonthBucketBounds[] = [];
  for (let i = 5; i >= 0; i -= 1) {
    const mDate = subMonths(new Date(curStart), i);
    const ms = startOfMonthMs(mDate.getTime());
    buckets.push({
      monthMs: ms,
      startMs: ms,
      endMs: endOfMonthMs(ms),
    });
  }

  const [categoryRows, splitTotals, topNotes, cashflowTotals, budgetsOverview] =
    await Promise.all([
      getCategorySpendComparison(curStart, curEnd, prevStart, prevEnd, excludeReimbursable),
      getRecurringVsDiscretionaryTotals(curStart, curEnd, excludeReimbursable),
      getTopExpenseNotes(curStart, curEnd, excludeReimbursable, 5),
      getCashflowForMonths(buckets, excludeReimbursable),
      getMonthlyBudgetsOverview(monthEpochMs),
    ]);

  const categoryTrends: CategoryTrendItem[] = categoryRows
    .map((row) => ({
      categoryId: row.categoryId,
      categoryName: row.categoryName,
      categoryColor: row.categoryColor,
      currentMinor: row.currentMinor,
      previousMinor: row.previousMinor,
      deltaMinor: row.currentMinor - row.previousMinor,
      deltaPct: computeMoMDeltaPct(row.currentMinor, row.previousMinor),
    }))
    .sort((a, b) => b.currentMinor - a.currentMinor || b.previousMinor - a.previousMinor);

  const daysLeft = computeRemainingMonthDays(monthEpochMs);
  const budgetPace: BudgetPaceItem[] =
    daysLeft > 0
      ? budgetsOverview.items.map((item) => ({
          categoryId: item.categoryId,
          categoryName: item.categoryName,
          categoryColor: item.categoryColor,
          remainingMinor: item.remainingMinor,
          daysLeft,
          safeDailyMinor: computeSafeDailyPaceMinor(item.remainingMinor, daysLeft),
          overBudget: item.remainingMinor < 0,
        }))
      : [];

  const recurringTotal = splitTotals.recurringMinor + splitTotals.discretionaryMinor;
  const cashflow: MonthlyCashflowPoint[] = buckets.map((b, idx) => {
    const sums = cashflowTotals[idx] ?? { incomeMinor: 0, expenseMinor: 0 };
    return {
      monthMs: b.monthMs,
      label: format(b.monthMs, 'MMM yy'),
      incomeMinor: sums.incomeMinor,
      expenseMinor: sums.expenseMinor,
      netMinor: sums.incomeMinor - sums.expenseMinor,
    };
  });

  const currentCashflow = cashflow[cashflow.length - 1] ?? {
    incomeMinor: 0,
    expenseMinor: 0,
  };

  return {
    monthMs: curStart,
    previousMonthLabel: format(prevMonthDate, 'MMM'),
    excludeReimbursable,
    totalExpenseMinor: currentCashflow.expenseMinor,
    totalIncomeMinor: currentCashflow.incomeMinor,
    categoryTrends,
    budgetPace,
    recurringSplit: {
      recurringMinor: splitTotals.recurringMinor,
      discretionaryMinor: splitTotals.discretionaryMinor,
      totalMinor: recurringTotal,
      recurringPct: computeSharePct(splitTotals.recurringMinor, recurringTotal),
    },
    topNotes,
    cashflow,
  };
}
