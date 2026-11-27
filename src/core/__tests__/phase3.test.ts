import { describe, expect, it } from 'vitest';

import {
  buildOngoingNotificationContent,
  formatOngoingSummaryTitle,
  formatSavedFeedbackTitle,
} from '@/modules/notification/summary';
import { runParserPipeline } from '@/modules/parser/pipeline';
import type {
  ParserAccountItem,
  ParserCategoryItem,
  ParserKeywordRuleItem,
} from '@/modules/parser/types';

const ACCOUNTS: ParserAccountItem[] = [
  { id: 'acc_cash', name: 'Cash', type: 'cash' },
  { id: 'acc_upi', name: 'UPI', type: 'upi' },
];

const CATEGORIES: ParserCategoryItem[] = [
  { id: 'cat_food', name: 'Food', kind: 'expense' },
  { id: 'cat_bills', name: 'Bills', kind: 'expense' },
  { id: 'cat_salary', name: 'Salary', kind: 'income' },
];

const KEYWORD_RULES: ParserKeywordRuleItem[] = [
  { kind: 'category', keyword: 'chai', target: 'cat_food', hitCount: 5 },
  { kind: 'category', keyword: 'electricity', target: 'cat_bills', hitCount: 3 },
];

function parse(rawText: string, forcedType?: 'expense' | 'income') {
  return runParserPipeline({
    rawText,
    forcedType,
    accounts: ACCOUNTS,
    categories: CATEGORIES,
    keywordRules: KEYWORD_RULES,
    defaultAccountId: 'acc_cash',
  });
}

describe('quick-entry parser spec examples', () => {
  it('parses "250 chai"', () => {
    const res = parse('250 chai');
    expect(res.amountMinor).toBe(25000);
    expect(res.note).toBe('chai');
    expect(res.type).toBe('expense');
    expect(res.categoryId).toBe('cat_food');
    expect(res.needsReview).toBe(false);
  });

  it('parses "bought flowers 20"', () => {
    const res = parse('bought flowers 20');
    expect(res.amountMinor).toBe(2000);
    expect(res.note).toBe('bought flowers');
    expect(res.type).toBe('expense');
    expect(res.categoryId).toBeNull();
    expect(res.needsReview).toBe(true);
  });

  it('parses "received 5000 from raj"', () => {
    const res = parse('received 5000 from raj');
    expect(res.amountMinor).toBe(500000);
    expect(res.note).toBe('received from raj');
    expect(res.type).toBe('income');
  });

  it('parses "paid 1200 electricity"', () => {
    const res = parse('paid 1200 electricity');
    expect(res.amountMinor).toBe(120000);
    expect(res.note).toBe('paid electricity');
    expect(res.type).toBe('expense');
    expect(res.categoryId).toBe('cat_bills');
  });

  it('parses "250 chai @upi"', () => {
    const res = parse('250 chai @upi');
    expect(res.amountMinor).toBe(25000);
    expect(res.note).toBe('chai');
    expect(res.accountId).toBe('acc_upi');
    expect(res.accountName).toBe('UPI');
  });

  it('parses "+50000 salary"', () => {
    const res = parse('+50000 salary');
    expect(res.amountMinor).toBe(5000000);
    expect(res.note).toBe('salary');
    expect(res.type).toBe('income');
  });
});

describe('parser edge cases, shorthands, and precedence', () => {
  it('supports k shorthand without float errors', () => {
    expect(parse('1.5k dinner').amountMinor).toBe(150000);
    expect(parse('2k rent').amountMinor).toBe(200000);
    expect(parse('1.5k dinner').note).toBe('dinner');
  });

  it('handles conflicting intent keywords without guessing', () => {
    const res = parse('paid back received 300');
    expect(res.amountMinor).toBe(30000);
    expect(res.type).toBe('expense');
    expect(res.needsReview).toBe(true);
    expect(res.note).toBe('paid back received');
  });

  it('respects forcedType from notification action over explicit sign and intent', () => {
    const forcedIncome = parse('paid 500 lunch', 'income');
    expect(forcedIncome.type).toBe('income');

    const forcedExpense = parse('+500 bonus', 'expense');
    expect(forcedExpense.type).toBe('expense');
  });

  it('returns null amountMinor when no amount exists', () => {
    const res = parse('chai with friends');
    expect(res.amountMinor).toBeNull();
    expect(res.note).toBe('chai with friends');
  });

  it('prefers higher hitCount category keyword rule', () => {
    const res = runParserPipeline({
      rawText: '100 chai',
      accounts: ACCOUNTS,
      categories: [
        { id: 'c1', name: 'Food', kind: 'expense' },
        { id: 'c2', name: 'Fun', kind: 'expense' },
      ],
      keywordRules: [
        { kind: 'category', keyword: 'chai', target: 'c2', hitCount: 2 },
        { kind: 'category', keyword: 'chai', target: 'c1', hitCount: 9 },
      ],
      defaultAccountId: 'acc_cash',
    });
    expect(res.categoryId).toBe('c1');
  });
});

describe('notification summary and feedback formatting', () => {
  it('formats ongoing title and optional contributor body', async () => {
    expect(formatOngoingSummaryTitle(25000, 1245000)).toBe('Today ₹250 · Month ₹12,450');
    expect(formatSavedFeedbackTitle(25000, 'Food')).toBe('Saved ₹250 · Food');
    expect(formatSavedFeedbackTitle(25000, null)).toBe('Saved ₹250');

    const noBudgets = await buildOngoingNotificationContent(25000, 1245000, []);
    expect(noBudgets).toEqual({ title: 'Today ₹250 · Month ₹12,450' });

    const withBudget = await buildOngoingNotificationContent(25000, 1245000, [
      () => 'Food ₹3,200 / ₹5,000',
    ]);
    expect(withBudget).toEqual({
      title: 'Today ₹250 · Month ₹12,450',
      body: 'Food ₹3,200 / ₹5,000',
    });
  });
});
