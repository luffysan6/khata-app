/// <reference types="node" />
import zlib from 'node:zlib';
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
import {
  buildBackupJson,
  parseAndSummarizeBackupBytes,
  validateAndSummarizeBackup,
} from '@/modules/export/serializer';
import { buildZipArchive, crc32, parseZipArchive } from '@/modules/export/zip';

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

describe('portable ZIP backup archive and DEFLATE reader', () => {
  it('round-trips backup.json and receipt binaries via buildZipArchive and parseAndSummarizeBackupBytes', () => {
    const json = buildBackupJson({
      exportedAt: 1700000002000,
      accounts: [
        {
          id: 'acc_1',
          name: 'Cash',
          type: 'cash',
          openingBalanceMinor: 0,
          archived: false,
          sort: 1,
          createdAt: 1700000000000,
          updatedAt: 1700000000000,
          deletedAt: null,
        },
      ],
      categories: [],
      transactions: [
        {
          id: 'tx_1',
          type: 'expense',
          amountMinor: 25000,
          accountId: 'acc_1',
          toAccountId: null,
          categoryId: null,
          note: 'chai',
          occurredAt: 1700000000000,
          attachmentUri: 'attachments/01RECEIPT.jpg',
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

    const receiptBytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
    const zipBytes = buildZipArchive([
      { name: 'backup.json', data: new TextEncoder().encode(json) },
      { name: 'attachments/01RECEIPT.jpg', data: receiptBytes },
    ]);

    const dryRun = parseAndSummarizeBackupBytes(zipBytes, 'ledger-archive.zip');
    expect(dryRun.ok).toBe(true);
    if (dryRun.ok) {
      expect(dryRun.summary.bundledAttachmentCount).toBe(1);
      expect(dryRun.bundledAttachments?.['attachments/01RECEIPT.jpg']).toEqual(receiptBytes);
    }
  });

  it('decompresses RFC 1951 DEFLATE entries inside externally compressed ZIP archives', () => {
    const payload = new TextEncoder().encode(
      '{"hello":"ledger","items":[' + Array.from({ length: 40 }, (_, i) => i).join(',') + ']}'
    );
    const deflated = new Uint8Array(zlib.deflateRawSync(payload));
    const nameBytes = new TextEncoder().encode('backup.json');
    const checksum = crc32(payload);

    // Construct a minimal DEFLATE (method=8) ZIP archive
    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0x0800, true);
    lv.setUint16(8, 8, true); // DEFLATE
    lv.setUint32(14, checksum, true);
    lv.setUint32(18, deflated.length, true);
    lv.setUint32(22, payload.length, true);
    lv.setUint16(26, nameBytes.length, true);
    localHeader.set(nameBytes, 30);

    const centralOffset = localHeader.length + deflated.length;
    const centralHeader = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(centralHeader.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(8, 0x0800, true);
    cv.setUint16(10, 8, true); // DEFLATE
    cv.setUint32(16, checksum, true);
    cv.setUint32(20, deflated.length, true);
    cv.setUint32(24, payload.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, 0, true);
    centralHeader.set(nameBytes, 46);

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, 1, true);
    ev.setUint16(10, 1, true);
    ev.setUint32(12, centralHeader.length, true);
    ev.setUint32(16, centralOffset, true);

    const zip = new Uint8Array(centralOffset + centralHeader.length + eocd.length);
    zip.set(localHeader, 0);
    zip.set(deflated, localHeader.length);
    zip.set(centralHeader, centralOffset);
    zip.set(eocd, centralOffset + centralHeader.length);

    const parsed = parseZipArchive(zip);
    expect(parsed.get('backup.json')).toEqual(payload);
  });
});
