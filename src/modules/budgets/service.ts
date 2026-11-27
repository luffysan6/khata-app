import {
  createId,
  endOfMonthMs,
  eventBus,
  initializeDatabase,
  nowMs,
  startOfMonthMs,
  sumMinor,
} from '@/core';
import { getActiveCategories } from '@/modules/categories';
import {
  MAX_ROLLOVER_LOOKBACK_MONTHS,
  buildPriorRolloverRanges,
  computeBudgetCarryOverMinor,
  computeBudgetProgressItem,
  formatBudgetNotificationLine,
  pickMostAtRiskBudget,
  type BudgetProgressItem,
} from './progress';
import {
  findBudgetByCategoryId,
  findBudgetById,
  findDeletedBudgetById,
  getExpenseSpendByCategoryForMonth,
  getMonthlyExpenseSpendHistoryByCategory,
  insertBudgetRow,
  listActiveBudgets,
  restoreBudgetRow,
  softDeleteBudgetRow,
  updateBudgetRow,
} from './repo';
import { upsertBudgetInputSchema, type BudgetRow, type UpsertBudgetInput } from './schema';

export {
  MAX_ROLLOVER_LOOKBACK_MONTHS,
  buildPriorRolloverRanges,
  computeBudgetCarryOverMinor,
};

export interface MonthlyBudgetsOverview {
  items: BudgetProgressItem[];
  totalLimitMinor: number;
  totalSpentMinor: number;
  totalRemainingMinor: number;
}

export async function getMonthlyBudgetsOverview(
  monthEpochMs: number = nowMs()
): Promise<MonthlyBudgetsOverview> {
  await initializeDatabase();
  const start = startOfMonthMs(monthEpochMs);
  const end = endOfMonthMs(monthEpochMs);

  const [budgetRows, expenseCategories, spendMap] = await Promise.all([
    listActiveBudgets(),
    getActiveCategories('expense'),
    getExpenseSpendByCategoryForMonth(start, end),
  ]);

  const rolloverBudgets = budgetRows.filter(
    (b) => b.rollover && startOfMonthMs(b.createdAt) < start
  );
  const priorRanges =
    rolloverBudgets.length > 0
      ? buildPriorRolloverRanges(
          Math.min(...rolloverBudgets.map((b) => b.createdAt)),
          monthEpochMs
        )
      : [];

  const historyMap =
    priorRanges.length > 0
      ? await getMonthlyExpenseSpendHistoryByCategory(priorRanges)
      : new Map<string, number[]>();

  const catMap = new Map(expenseCategories.map((c) => [c.id, c]));

  const items: BudgetProgressItem[] = [];
  for (const row of budgetRows) {
    const cat = catMap.get(row.categoryId);
    if (!cat) {
      continue;
    }
    const spentMinor = spendMap.get(row.categoryId) ?? 0;
    const carryOverMinor = row.rollover
      ? computeBudgetCarryOverMinor(
          row.amountMinor,
          row.createdAt,
          monthEpochMs,
          priorRanges,
          historyMap.get(row.categoryId) ?? []
        )
      : 0;

    items.push(
      computeBudgetProgressItem({
        id: row.id,
        categoryId: row.categoryId,
        categoryName: cat.name,
        categoryColor: cat.color,
        limitMinor: row.amountMinor,
        carryOverMinor,
        spentMinor,
        rollover: row.rollover,
      })
    );
  }

  items.sort((a, b) => {
    if (b.ratio !== a.ratio) {
      return b.ratio - a.ratio;
    }
    return a.categoryName.localeCompare(b.categoryName);
  });

  const totalLimitMinor = sumMinor(items.map((i) => i.limitMinor));
  const totalSpentMinor = sumMinor(items.map((i) => i.spentMinor));

  return {
    items,
    totalLimitMinor,
    totalSpentMinor,
    totalRemainingMinor: totalLimitMinor - totalSpentMinor,
  };
}

export async function upsertBudget(rawInput: UpsertBudgetInput): Promise<BudgetRow> {
  await initializeDatabase();
  const input = upsertBudgetInputSchema.parse(rawInput);
  const ts = nowMs();

  const existing = await findBudgetByCategoryId(input.categoryId);
  if (existing) {
    await updateBudgetRow(existing.id, {
      amountMinor: input.amountMinor,
      rollover: input.rollover,
      updatedAt: ts,
    });
    await eventBus.emit('budget.updated', { id: existing.id });
    await eventBus.emit('notification.refreshRequested', { reason: 'budget.updated' });
    return {
      ...existing,
      amountMinor: input.amountMinor,
      rollover: input.rollover,
      updatedAt: ts,
    };
  }

  const row: BudgetRow = {
    id: createId(ts),
    categoryId: input.categoryId,
    amountMinor: input.amountMinor,
    period: 'monthly',
    rollover: input.rollover,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  };

  await insertBudgetRow(row);
  await eventBus.emit('budget.updated', { id: row.id });
  await eventBus.emit('notification.refreshRequested', { reason: 'budget.updated' });
  return row;
}

export async function deleteBudget(id: string): Promise<boolean> {
  await initializeDatabase();
  const existing = await findBudgetById(id);
  if (!existing) {
    return false;
  }

  await softDeleteBudgetRow(id, nowMs());
  await eventBus.emit('budget.updated', { id });
  await eventBus.emit('notification.refreshRequested', { reason: 'budget.deleted' });
  return true;
}

export async function restoreBudget(id: string): Promise<boolean> {
  await initializeDatabase();
  const existing = await findDeletedBudgetById(id);
  if (!existing) {
    return false;
  }

  await restoreBudgetRow(id, nowMs());
  await eventBus.emit('budget.updated', { id });
  await eventBus.emit('notification.refreshRequested', { reason: 'budget.restored' });
  return true;
}

export async function getNotificationBudgetLine(): Promise<string | null> {
  const overview = await getMonthlyBudgetsOverview(nowMs());
  const mostAtRisk = pickMostAtRiskBudget(overview.items);
  return mostAtRisk ? formatBudgetNotificationLine(mostAtRisk) : null;
}
