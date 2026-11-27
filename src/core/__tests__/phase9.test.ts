import { afterEach, describe, expect, it } from 'vitest';

import {
  DEFAULT_CURRENCY_CONFIG,
  formatMoney,
  parseDecimalToMinor,
  setActiveCurrencyConfig,
} from '@/core/money';
import { applyKeypadKey, formatLiveAmountDisplay } from '@/core/ui/keypad-utils';
import {
  inferCsvColumnMapping,
  parseCsvGrid,
  parseCsvToDraftRows,
} from '@/modules/importer/csv';
import { matchDuplicatesAgainstExisting } from '@/modules/importer/dedup';
import { parsePastedStatementText } from '@/modules/importer/sms-parser';
import { parseAmountTokenToMinor } from '@/modules/parser/rules';
import {
  validateSplitsForTotal,
  validateTransactionSplitBackupRows,
} from '@/modules/splits/schema';

afterEach(() => {
  setActiveCurrencyConfig(DEFAULT_CURRENCY_CONFIG);
});

describe('Phase 9.3 configurable currency and grouping', () => {
  it('formats standard grouping, 0-decimal currencies, and parses decimal inputs', () => {
    setActiveCurrencyConfig({
      code: 'USD',
      symbol: '$',
      minorDecimals: 2,
      grouping: 'standard',
    });
    expect(formatMoney(1245050)).toBe('$12,450.50');
    expect(parseDecimalToMinor('$1,245.50', { minorDecimals: 2, currencySymbol: '$' })).toBe(124550);
    expect(parseAmountTokenToMinor('$45.50', { minorDecimals: 2, currencySymbol: '$' })).toBe(4550);

    setActiveCurrencyConfig({
      code: 'JPY',
      symbol: '¥',
      minorDecimals: 0,
      grouping: 'standard',
    });
    expect(formatMoney(12500)).toBe('¥12,500');
    expect(formatLiveAmountDisplay('1250')).toBe('¥1,250');
    expect(applyKeypadKey('125', '.', 0)).toBe('125');
    expect(parseDecimalToMinor('¥12.50', { minorDecimals: 0, currencySymbol: '¥' })).toBeNull();
  });
});

describe('Phase 9.1 itemized splits invariants and backup validation', () => {
  it('enforces exact split sum and validates backup FK references', () => {
    expect(validateSplitsForTotal([], 185000)).toEqual({ ok: true, mode: 'clear' });
    expect(
      validateSplitsForTotal([{ categoryId: 'cat_food', amountMinor: 185000, note: '' }], 185000).ok
    ).toBe(false);
    expect(
      validateSplitsForTotal(
        [
          { categoryId: 'cat_food', amountMinor: 120000, note: 'Groceries' },
          { categoryId: 'cat_health', amountMinor: 45000, note: 'Meds' },
          { categoryId: 'cat_shop', amountMinor: 20000, note: '' },
        ],
        185000
      ).ok
    ).toBe(true);

    expect(
      validateSplitsForTotal(
        [
          { categoryId: 'cat_food', amountMinor: 100000, note: '' },
          { categoryId: 'cat_health', amountMinor: 50000, note: '' },
        ],
        185000
      ).ok
    ).toBe(false);

    expect(
      validateTransactionSplitBackupRows(
        [
          {
            id: 'sp_1',
            createdAt: 1700000000000,
            updatedAt: 1700000000000,
            deletedAt: null,
            transactionId: 'tx_1',
            categoryId: 'cat_missing',
            amountMinor: 5000,
            note: '',
            sort: 0,
          },
        ],
        new Set(['tx_1']),
        new Set(['cat_food'])
      ).ok
    ).toBe(false);
  });
});

describe('Phase 9.2 local CSV and statement importer with dedup', () => {
  it('parses quoted bank CSV rows, SMS lines, and flags +-24h duplicates', () => {
    const csv = [
      'Date,Description,Debit,Credit',
      '2026-11-26,"Zomato, Lunch Order",450.00,',
      '27/11/2026,Salary Credit,,50000',
    ].join('\n');

    const grid = parseCsvGrid(csv);
    const mapping = inferCsvColumnMapping(grid[0]);
    const csvDrafts = parseCsvToDraftRows(grid, mapping, 2);

    expect(csvDrafts).toHaveLength(2);
    expect(csvDrafts[0]).toMatchObject({
      type: 'expense',
      amountMinor: 45000,
      description: 'Zomato, Lunch Order',
    });
    expect(csvDrafts[1]).toMatchObject({
      type: 'income',
      amountMinor: 5000000,
      description: 'Salary Credit',
    });

    const smsDrafts = parsePastedStatementText(
      'Debited Rs. 250.00 for Chai Point on 27-11-2026\nCredited INR 1,500 refund on 27/11/2026',
      2
    );
    expect(smsDrafts).toHaveLength(2);
    expect(smsDrafts[0].type).toBe('expense');
    expect(smsDrafts[0].amountMinor).toBe(25000);
    expect(smsDrafts[1].type).toBe('income');
    expect(smsDrafts[1].amountMinor).toBe(150000);

    const dupChecks = matchDuplicatesAgainstExisting(csvDrafts, [
      {
        id: 'existing_1',
        type: 'expense',
        amountMinor: 45000,
        occurredAt: csvDrafts[0].occurredAt + 60 * 60 * 1000,
        note: 'zomato',
      },
    ]);
    expect(dupChecks[0].isDuplicate).toBe(true);
    expect(dupChecks[1].isDuplicate).toBe(false);
  });
});
