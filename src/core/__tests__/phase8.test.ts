import { describe, expect, it } from 'vitest';

import { buildFtsMatchQuery } from '@/core/db/fts';
import { moduleRegistry } from '@/core/registry';
import {
  computeMoMDeltaPct,
  computeRemainingMonthDays,
  computeSafeDailyPaceMinor,
  computeSharePct,
} from '@/modules/insights/calculations';
import { runParserPipeline } from '@/modules/parser/pipeline';
import { extractHashtagsFromText, hashtagParserRule } from '@/modules/tags/parser-rule';
import {
  validateTagBackupRows,
  validateTransactionTagBackupRows,
} from '@/modules/tags/schema';
import { resolveSearchDateRange } from '@/modules/transactions/search-dates';

describe('FTS5 query builder & date preset range', () => {
  it('sanitizes arbitrary text into safe FTS5 prefix queries', () => {
    expect(buildFtsMatchQuery('chai @upi - 250!')).toBe('"chai"* AND "upi"* AND "250"*');
    expect(buildFtsMatchQuery('   --- @@@   ')).toBeNull();
  });

  it('resolves search date presets accurately', () => {
    const ref = new Date(2026, 10, 27, 15, 0, 0).getTime();
    expect(resolveSearchDateRange('all', ref)).toEqual({ startMs: null, endMs: null });
    const monthRange = resolveSearchDateRange('this_month', ref);
    expect(monthRange.startMs).toBe(new Date(2026, 10, 1, 0, 0, 0, 0).getTime());
    expect(monthRange.endMs).toBeGreaterThanOrEqual(ref);
  });
});

describe('hashtag extraction & parser rule', () => {
  it('extracts normalized hashtags while preserving original user note', () => {
    expect(extractHashtagsFromText('250 chai #Goa-Trip #work #work')).toEqual([
      'goa-trip',
      'work',
    ]);

    const parsed = runParserPipeline(
      {
        rawText: '250 chai #Goa-Trip',
        accounts: [{ id: 'acc_cash', name: 'Cash', type: 'cash' }],
        categories: [],
        keywordRules: [],
        defaultAccountId: 'acc_cash',
      },
      [
        ...([
          // Minimal pipeline check with hashtag rule included
        ]),
        hashtagParserRule,
      ]
    );
    expect(parsed.tags).toEqual(['goa-trip']);
    expect(parsed.note).toBe('250 chai #Goa-Trip');
  });

  it('picks up parserRules contributed via ModuleRegistry without direct parser imports', () => {
    moduleRegistry.clear();
    try {
      moduleRegistry.register({
        id: 'tags-test',
        name: 'Tags Test',
        parserRules: [hashtagParserRule],
      });

      const parsed = runParserPipeline({
        rawText: '250 chai #Work',
        accounts: [{ id: 'acc_cash', name: 'Cash', type: 'cash' }],
        categories: [],
        keywordRules: [],
        defaultAccountId: 'acc_cash',
      });

      expect(parsed.amountMinor).toBe(25000);
      expect(parsed.tags).toEqual(['work']);
      expect(parsed.note).toBe('chai #Work');
    } finally {
      moduleRegistry.clear();
    }
  });
});

describe('deterministic insights calculations', () => {
  it('computes MoM deltas, safe daily pace, and recurring shares', () => {
    expect(computeMoMDeltaPct(11200, 10000)).toBe(12);
    expect(computeMoMDeltaPct(8000, 10000)).toBe(-20);
    expect(computeMoMDeltaPct(5000, 0)).toBeNull();

    const ref = new Date(2026, 10, 22, 10, 0, 0).getTime();
    const daysLeft = computeRemainingMonthDays(ref, ref); // Nov has 30 days -> 9 days left (22..30)
    expect(daysLeft).toBe(9);
    expect(computeSafeDailyPaceMinor(90000, daysLeft)).toBe(10000);
    expect(computeSafeDailyPaceMinor(-5000, daysLeft)).toBeNull();
    expect(computeSharePct(3000, 10000)).toBe(30);
  });
});

describe('modular tag backup validation', () => {
  it('validates tag rows and rejects orphaned transaction tag links', () => {
    const tagCheck = validateTagBackupRows([
      {
        id: 'tag_1',
        name: 'work',
        color: '#475569',
        reimbursable: true,
        archived: false,
        createdAt: 1700000000000,
        updatedAt: 1700000000000,
        deletedAt: null,
      },
    ]);
    expect(tagCheck.ok).toBe(true);

    const brokenLink = validateTransactionTagBackupRows(
      [
        {
          id: 'tt_1',
          transactionId: 'missing_tx',
          tagId: 'tag_1',
          createdAt: 1700000000000,
          updatedAt: 1700000000000,
          deletedAt: null,
        },
      ],
      new Set(['tx_1'])
    );
    expect(brokenLink.ok).toBe(false);
  });
});
