import { describe, expect, it } from 'vitest';

import {
  applyKeypadKey,
  formatLiveAmountDisplay,
  keypadStringToMinor,
  minorToKeypadString,
} from '@/core/ui/keypad-utils';
import { createTransactionInputSchema } from '@/modules/transactions/schema';
import { buildLedgerListItems } from '@/modules/transactions/ledger-rows';

describe('custom keypad utils', () => {
  it('handles digits, decimals, and backspace without float errors', () => {
    let val = '';
    val = applyKeypadKey(val, '2');
    val = applyKeypadKey(val, '5');
    val = applyKeypadKey(val, '0');
    expect(val).toBe('250');
    expect(formatLiveAmountDisplay(val)).toBe('₹250');
    expect(keypadStringToMinor(val)).toBe(25000);

    val = applyKeypadKey(val, '.');
    expect(formatLiveAmountDisplay(val)).toBe('₹250.');
    val = applyKeypadKey(val, '5');
    expect(formatLiveAmountDisplay(val)).toBe('₹250.5');
    expect(keypadStringToMinor(val)).toBe(25050);

    val = applyKeypadKey(val, '7');
    val = applyKeypadKey(val, '9'); // third decimal ignored
    expect(val).toBe('250.57');
    expect(keypadStringToMinor(val)).toBe(25057);

    val = applyKeypadKey(val, 'backspace');
    expect(val).toBe('250.5');
  });

  it('converts minor units back to editable keypad strings', () => {
    expect(minorToKeypadString(25000)).toBe('250');
    expect(minorToKeypadString(25050)).toBe('250.5');
    expect(minorToKeypadString(25005)).toBe('250.05');
    expect(minorToKeypadString(0)).toBe('');
  });
});

describe('transaction validation', () => {
  it('validates expense with only amount and account', () => {
    const parsed = createTransactionInputSchema.safeParse({
      type: 'expense',
      amountMinor: 25000,
      accountId: 'acc-cash',
    });
    expect(parsed.success).toBe(true);
  });

  it('rejects transfer without distinct destination account', () => {
    const missingTo = createTransactionInputSchema.safeParse({
      type: 'transfer',
      amountMinor: 10000,
      accountId: 'acc-cash',
    });
    expect(missingTo.success).toBe(false);

    const sameAccount = createTransactionInputSchema.safeParse({
      type: 'transfer',
      amountMinor: 10000,
      accountId: 'acc-cash',
      toAccountId: 'acc-cash',
    });
    expect(sameAccount.success).toBe(false);
  });
});

describe('ledger day grouping', () => {
  it('groups sorted items under day headers', () => {
    const ref = new Date(2026, 10, 26, 18, 0, 0).getTime();
    const t1 = new Date(2026, 10, 26, 14, 0, 0).getTime();
    const t2 = new Date(2026, 10, 26, 9, 0, 0).getTime();
    const t3 = new Date(2026, 10, 25, 20, 0, 0).getTime();

    const rows = buildLedgerListItems(
      [
        {
          id: '1',
          type: 'expense',
          amountMinor: 25000,
          accountId: 'a1',
          accountName: 'Cash',
          toAccountId: null,
          toAccountName: null,
          categoryId: 'c1',
          categoryName: 'Food',
          categoryColor: '#B45309',
          note: 'chai',
          occurredAt: t1,
          attachmentUri: null,
          source: 'app',
          needsReview: false,
        },
        {
          id: '2',
          type: 'expense',
          amountMinor: 5000,
          accountId: 'a1',
          accountName: 'Cash',
          toAccountId: null,
          toAccountName: null,
          categoryId: null,
          categoryName: null,
          categoryColor: null,
          note: '',
          occurredAt: t2,
          attachmentUri: null,
          source: 'app',
          needsReview: true,
        },
        {
          id: '3',
          type: 'income',
          amountMinor: 500000,
          accountId: 'a2',
          accountName: 'UPI',
          toAccountId: null,
          toAccountName: null,
          categoryId: 'c2',
          categoryName: 'Salary',
          categoryColor: '#15803D',
          note: 'bonus',
          occurredAt: t3,
          attachmentUri: null,
          source: 'app',
          needsReview: false,
        },
      ],
      ref
    );

    expect(rows.map((r) => (r.kind === 'header' ? r.title : r.item.id))).toEqual([
      'Today',
      '1',
      '2',
      'Yesterday',
      '3',
    ]);
  });
});
