import { describe, expect, it } from 'vitest';

import type { AccountRow, CategoryRow, TransactionRow } from '@/core/db/schema';
import {
  buildBackupJson,
  buildTransactionsCsv,
  validateAndSummarizeBackup,
} from '@/modules/export/serializer';
import { runParserPipeline } from '@/modules/parser/pipeline';

const ACCOUNTS: AccountRow[] = [
  {
    id: 'acc_cash',
    name: 'Cash',
    type: 'cash',
    openingBalanceMinor: 0,
    archived: false,
    sort: 1,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    deletedAt: null,
  },
];

const CATEGORIES: CategoryRow[] = [
  {
    id: 'cat_food',
    name: 'Food',
    kind: 'expense',
    icon: 'utensils',
    color: '#B45309',
    sort: 1,
    archived: false,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    deletedAt: null,
  },
];

const TRANSACTIONS: TransactionRow[] = [
  {
    id: 'tx_1',
    type: 'expense',
    amountMinor: 25050,
    accountId: 'acc_cash',
    toAccountId: null,
    categoryId: 'cat_food',
    note: 'chai, "bun"',
    occurredAt: new Date(2026, 10, 26, 10, 15, 0).getTime(),
    attachmentUri: 'file:///data/user/0/com.personal.ledger/files/attachments/01TEST.jpg',
    source: 'app',
    recurringId: null,
    needsReview: false,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    deletedAt: null,
  },
  {
    id: 'tx_deleted',
    type: 'expense',
    amountMinor: 99900,
    accountId: 'acc_cash',
    toAccountId: null,
    categoryId: 'cat_food',
    note: 'deleted row',
    occurredAt: new Date(2026, 10, 26, 11, 0, 0).getTime(),
    attachmentUri: null,
    source: 'app',
    recurringId: null,
    needsReview: false,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
    deletedAt: 1700000001000,
  },
];

describe('export CSV and JSON backup / dry-run import', () => {
  it('exports active transactions to RFC-4180 escaped CSV without float artifacts', () => {
    const csv = buildTransactionsCsv(TRANSACTIONS, ACCOUNTS, CATEGORIES);
    const lines = csv.trim().split('\r\n');

    expect(lines).toHaveLength(2);
    expect(lines[0]).toBe(
      'date,time,type,amount,account,to_account,category,note,source,needs_review,attachment'
    );
    expect(lines[1]).toBe(
      '2026-11-26,10:15:00,expense,250.50,Cash,,Food,"chai, ""bun""",app,false,file:///data/user/0/com.personal.ledger/files/attachments/01TEST.jpg'
    );
  });

  it('round-trips full JSON backup through Zod dry-run summary', () => {
    const json = buildBackupJson({
      exportedAt: 1700000002000,
      accounts: ACCOUNTS,
      categories: CATEGORIES,
      transactions: TRANSACTIONS,
      budgets: [],
      recurringRules: [],
      keywordRules: [],
      settings: [],
    });

    const dryRun = validateAndSummarizeBackup(json);
    expect(dryRun.ok).toBe(true);
    if (dryRun.ok) {
      expect(dryRun.summary.counts.accounts).toBe(1);
      expect(dryRun.summary.counts.categories).toBe(1);
      expect(dryRun.summary.counts.transactions).toBe(1); // excludes soft-deleted
      expect(dryRun.summary.totalExpenseMinor).toBe(25050);
      expect(dryRun.payload.transactions).toHaveLength(2); // preserves soft-deleted rows in restore payload
    }
  });

  it('rejects malformed or invalid schema JSON backups', () => {
    expect(validateAndSummarizeBackup('not json').ok).toBe(false);
    expect(validateAndSummarizeBackup('{"version":99}').ok).toBe(false);
  });
});

describe('user-editable intent words in parser', () => {
  it('supports adding custom own-language words and disabling defaults', () => {
    const withCustom = runParserPipeline({
      rawText: '500 mila raj',
      accounts: [{ id: 'acc_cash', name: 'Cash', type: 'cash' }],
      categories: [],
      keywordRules: [
        { kind: 'intent', keyword: 'mila', target: 'income', hitCount: 0 },
      ],
      defaultAccountId: 'acc_cash',
    });
    expect(withCustom.type).toBe('income');
    expect(withCustom.note).toBe('mila raj');

    const withDisabledDefault = runParserPipeline({
      rawText: '5000 salary',
      accounts: [{ id: 'acc_cash', name: 'Cash', type: 'cash' }],
      categories: [],
      keywordRules: [],
      disabledIntentWords: ['salary'],
      defaultAccountId: 'acc_cash',
    });
    expect(withDisabledDefault.type).toBe('expense');
  });
});
