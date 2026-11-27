import { describe, expect, it } from 'vitest';

import { computeAccountBalanceMinor } from '@/modules/accounts/balance';
import {
  computeBudgetProgressItem,
  computeBudgetStatus,
  formatBudgetNotificationLine,
  pickMostAtRiskBudget,
} from '@/modules/budgets/progress';

describe('account balance calculation', () => {
  it('computes balance from opening balance, income, expense, and transfers', () => {
    const txs = [
      { type: 'income' as const, amountMinor: 500000, accountId: 'bank', toAccountId: null },
      { type: 'expense' as const, amountMinor: 25000, accountId: 'cash', toAccountId: null },
      { type: 'transfer' as const, amountMinor: 100000, accountId: 'bank', toAccountId: 'cash' },
    ];

    const cashBal = computeAccountBalanceMinor('cash', 50000, txs);
    const bankBal = computeAccountBalanceMinor('bank', 100000, txs);

    // Cash: 500 - 250 + 1000 = 1250 -> 125000 paise
    expect(cashBal).toBe(125000);
    // Bank: 1000 + 5000 - 1000 = 5000 -> 500000 paise
    expect(bankBal).toBe(500000);
    // Total net worth preserved: (500 + 1000) + 5000 - 250 = 6250
    expect(cashBal + bankBal).toBe(625000);
  });
});

describe('budgets progress and warning thresholds', () => {
  it('classifies ok (<80%), warning (80-99%), and over (>=100%)', () => {
    expect(computeBudgetStatus(7900, 10000).status).toBe('ok');
    expect(computeBudgetStatus(8000, 10000).status).toBe('warning');
    expect(computeBudgetStatus(9900, 10000).status).toBe('warning');
    expect(computeBudgetStatus(10000, 10000).status).toBe('over');
    expect(computeBudgetStatus(12500, 10000).status).toBe('over');
  });

  it('picks the most at-risk budget for the ongoing notification line', () => {
    expect(pickMostAtRiskBudget([])).toBeNull();

    const food = computeBudgetProgressItem({
      id: 'b1',
      categoryId: 'c1',
      categoryName: 'Food',
      categoryColor: '#B45309',
      limitMinor: 500000,
      spentMinor: 420000, // 84%
      rollover: false,
    });
    const transport = computeBudgetProgressItem({
      id: 'b2',
      categoryId: 'c2',
      categoryName: 'Transport',
      categoryColor: '#475569',
      limitMinor: 200000,
      spentMinor: 100000, // 50%
      rollover: false,
    });

    const picked = pickMostAtRiskBudget([transport, food]);
    expect(picked?.id).toBe('b1');
    expect(formatBudgetNotificationLine(picked!)).toBe('Food ₹4,200 / ₹5,000');
  });
});
