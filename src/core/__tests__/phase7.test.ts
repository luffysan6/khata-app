import { describe, expect, it } from 'vitest';

import { toPortableAttachmentKey } from '@/core/attachment-keys';
import {
  clearDiagnostics,
  getRecentDiagnostics,
  recordDiagnostic,
} from '@/core/diagnostics';
import {
  buildPriorRolloverRanges,
  computeBudgetCarryOverMinor,
  computeBudgetProgressItem,
} from '@/modules/budgets/progress';
import { buildBackupJson, validateAndSummarizeBackup } from '@/modules/export/serializer';

describe('budget rollover carry-over math', () => {
  it('returns zero carry-over in creation month and accumulates prior surplus/overspend', () => {
    const octCreated = new Date(2026, 9, 10, 9, 0, 0).getTime();
    const decTarget = new Date(2026, 11, 5, 9, 0, 0).getTime();

    expect(buildPriorRolloverRanges(octCreated, octCreated)).toEqual([]);

    const ranges = buildPriorRolloverRanges(octCreated, decTarget);
    expect(ranges).toHaveLength(2); // Oct, Nov

    // Base 5000: Oct spent 4200 (+800), Nov spent 5300 (-300) => net carryOver +500
    const carryOver = computeBudgetCarryOverMinor(500000, octCreated, decTarget, ranges, [
      420000,
      530000,
    ]);
    expect(carryOver).toBe(50000);

    const progress = computeBudgetProgressItem({
      id: 'b1',
      categoryId: 'c1',
      categoryName: 'Food',
      categoryColor: '#B45309',
      limitMinor: 500000,
      carryOverMinor: carryOver,
      spentMinor: 440000,
      rollover: true,
    });
    expect(progress.baseLimitMinor).toBe(500000);
    expect(progress.limitMinor).toBe(550000);
    expect(progress.remainingMinor).toBe(110000);
    expect(progress.status).toBe('warning');
  });
});

describe('portable attachment keys and backup FK validation', () => {
  it('normalizes legacy document attachment URIs to relative keys', () => {
    expect(
      toPortableAttachmentKey('file:///data/user/0/com.personal.ledger/files/attachments/01ABC.jpg')
    ).toBe('attachments/01ABC.jpg');
    expect(toPortableAttachmentKey('attachments/01ABC.jpg')).toBe('attachments/01ABC.jpg');
  });

  it('rejects JSON backups with broken account or category references', () => {
    const json = buildBackupJson({
      exportedAt: 1700000002000,
      accounts: [],
      categories: [],
      transactions: [
        {
          id: 'tx_1',
          type: 'expense',
          amountMinor: 10000,
          accountId: 'missing_acc',
          toAccountId: null,
          categoryId: null,
          note: 'chai',
          occurredAt: 1700000000000,
          attachmentUri: null,
          source: 'app',
          recurringId: null,
          needsReview: false,
          createdAt: 1700000000000,
          updatedAt: 1700000000000,
          deletedAt: null,
        },
      ],
      budgets: [],
      recurringRules: [],
      keywordRules: [],
      settings: [],
    });

    const res = validateAndSummarizeBackup(json);
    expect(res.ok).toBe(false);
  });
});

describe('diagnostics ring buffer', () => {
  it('records and formats local errors cleanly', () => {
    clearDiagnostics();
    const msg = recordDiagnostic('test.scope', new Error('Disk full'));
    expect(msg).toBe('Disk full');
    expect(getRecentDiagnostics()).toHaveLength(1);
    clearDiagnostics();
  });
});
