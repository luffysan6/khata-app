import { beforeEach, describe, expect, it } from 'vitest';

import {
  __resetTestDatabases,
} from '@/core/__tests__/mocks/expo-sqlite';
import { __resetTestFilesystem } from '@/core/__tests__/mocks/expo-file-system';
import { initializeDatabase, moduleRegistry, resetDatabaseClientForTests } from '@/core';
import { createAccount, getAccountsWithBalances, getActiveAccounts } from '@/modules/accounts';
import { getMonthlyBudgetsOverview, upsertBudget } from '@/modules/budgets';
import { getActiveCategories } from '@/modules/categories';
import {
  cleanupUnusedReceiptFiles,
  commitBackupRestore,
  exportZipBackup,
  parseAndSummarizeBackupBytes,
} from '@/modules/export';
import { __getLastSharedUri } from '@/core/__tests__/mocks/expo-sharing';
import { File } from 'expo-file-system';
import { writeManagedAttachmentBytes, readManagedAttachmentBytes } from '@/core';
import { getMonthlyInsightsReport } from '@/modules/insights';
import { registerModules } from '@/modules';
import { getSplitsForTransaction, saveSplitsForTransaction } from '@/modules/splits';
import { createTag, getTagsForTransaction } from '@/modules/tags';
import {
  createTransaction,
  deleteTransaction,
  getLedgerMonthData,
  purgeExpiredDeletedTransactions,
  restoreTransaction,
  searchLedgerTransactions,
} from '@/modules/transactions';
import { db } from '@/core/db/client';
import { transactions } from '@/core/db/schema';
import { eq } from 'drizzle-orm';

let unwireModules: (() => void) | null = null;

beforeEach(async () => {
  if (unwireModules) {
    unwireModules();
    unwireModules = null;
  }
  moduleRegistry.clear();
  __resetTestDatabases();
  __resetTestFilesystem();
  resetDatabaseClientForTests();
  unwireModules = registerModules();
  await initializeDatabase();
});

describe('real SQLite integration across migrations, queries, FTS5, splits, and restore', () => {
  it('runs all Drizzle migrations, seeds defaults, and aggregates account balances in SQL', async () => {
    const initialAccounts = await getAccountsWithBalances();
    expect(initialAccounts.accounts.map((a) => a.name)).toEqual(['Cash', 'UPI']);

    const categories = await getActiveCategories('expense');
    expect(categories.length).toBeGreaterThanOrEqual(8);

    const savings = await createAccount({
      name: 'HDFC Savings',
      type: 'bank',
      openingBalanceMinor: 100000,
    });
    const cash = initialAccounts.accounts[0];
    const food = categories.find((c) => c.name === 'Food') ?? categories[0];

    await createTransaction({
      type: 'income',
      amountMinor: 500000,
      accountId: savings.id,
      note: 'Client invoice',
    });
    await createTransaction({
      type: 'transfer',
      amountMinor: 150000,
      accountId: savings.id,
      toAccountId: cash.id,
      note: 'ATM withdrawal',
    });
    await createTransaction({
      type: 'expense',
      amountMinor: 25000,
      accountId: cash.id,
      categoryId: food.id,
      note: 'Filter coffee #work',
    });

    const after = await getAccountsWithBalances();
    const cashAfter = after.accounts.find((a) => a.id === cash.id);
    const savingsAfter = after.accounts.find((a) => a.id === savings.id);

    expect(savingsAfter?.balanceMinor).toBe(100000 + 500000 - 150000);
    expect(cashAfter?.balanceMinor).toBe(150000 - 25000);
  });

  it('indexes transactions in FTS5 and resolves multi-facet search and soft-delete purge', async () => {
    const accounts = (await getAccountsWithBalances()).accounts;
    const categories = await getActiveCategories('expense');
    const food = categories.find((c) => c.name === 'Food') ?? categories[0];
    const acc = accounts[0];

    const reimbTag = await createTag({
      name: 'reimbursable',
      color: '#475569',
      reimbursable: true,
    });

    const tx1 = await createTransaction({
      type: 'expense',
      amountMinor: 35000,
      accountId: acc.id,
      categoryId: food.id,
      note: 'Masala dosa breakfast #reimbursable',
    });
    const tx2 = await createTransaction({
      type: 'expense',
      amountMinor: 12000,
      accountId: acc.id,
      categoryId: food.id,
      note: 'Metro card recharge',
    });

    const tx1Tags = await getTagsForTransaction(tx1.id);
    expect(tx1Tags.map((t) => t.id)).toContain(reimbTag.id);

    const ftsByNote = await searchLedgerTransactions({ query: 'dosa', datePreset: 'all' });
    expect(ftsByNote.totalCount).toBe(1);
    expect(ftsByNote.items[0]?.id).toBe(tx1.id);

    const ftsByAccount = await searchLedgerTransactions({ query: acc.name, datePreset: 'all' });
    expect(ftsByAccount.totalCount).toBe(2);

    const excludingReimb = await searchLedgerTransactions({
      datePreset: 'all',
      excludeReimbursable: true,
    });
    expect(excludingReimb.items.map((i) => i.id)).toEqual([tx2.id]);

    // Soft-delete + restore + >30d expired purge
    await deleteTransaction(tx2.id);
    const deletedMonth = await getLedgerMonthData(tx2.occurredAt);
    expect(deletedMonth.items.map((i) => i.id)).toEqual([tx1.id]);

    await restoreTransaction(tx2.id);
    const restoredMonth = await getLedgerMonthData(tx2.occurredAt);
    expect(restoredMonth.items).toHaveLength(2);

    await deleteTransaction(tx2.id);
    const fortyDaysAgo = Date.now() - 40 * 24 * 60 * 60 * 1000;
    await db.update(transactions).set({ deletedAt: fortyDaysAgo }).where(eq(transactions.id, tx2.id));
    const purged = await purgeExpiredDeletedTransactions();
    expect(purged).toBe(1);
  });

  it('aggregates itemized splits and rollover budgets in SQL without double-counting', async () => {
    const accounts = (await getAccountsWithBalances()).accounts;
    const categories = await getActiveCategories('expense');
    const food = categories.find((c) => c.name === 'Food') ?? categories[0];
    const health = categories.find((c) => c.name === 'Health') ?? categories[1];

    const oct = new Date(2026, 9, 10, 12, 0, 0).getTime();
    const nov = new Date(2026, 10, 15, 12, 0, 0).getTime();

    await upsertBudget({ categoryId: food.id, amountMinor: 500000, rollover: true });
    // Force budget createdAt back to October so November sees October carry-over
    const budgetsOverviewOct = await getMonthlyBudgetsOverview(oct);
    expect(budgetsOverviewOct.items[0]?.limitMinor).toBe(500000);

    await createTransaction({
      type: 'expense',
      amountMinor: 300000,
      accountId: accounts[0].id,
      categoryId: food.id,
      occurredAt: oct,
      note: 'October groceries',
    });

    const novTx = await createTransaction({
      type: 'expense',
      amountMinor: 185000,
      accountId: accounts[0].id,
      categoryId: food.id,
      occurredAt: nov,
      note: 'Supermarket mixed basket',
    });

    await saveSplitsForTransaction(novTx.id, 185000, [
      { categoryId: food.id, amountMinor: 120000, note: 'Groceries' },
      { categoryId: health.id, amountMinor: 65000, note: 'Vitamins' },
    ]);

    const splits = await getSplitsForTransaction(novTx.id);
    expect(splits).toHaveLength(2);

    const insightsNov = await getMonthlyInsightsReport(nov, false);
    const foodTrend = insightsNov.categoryTrends.find((t) => t.categoryId === food.id);
    const healthTrend = insightsNov.categoryTrends.find((t) => t.categoryId === health.id);

    expect(foodTrend?.currentMinor).toBe(120000);
    expect(foodTrend?.previousMinor).toBe(300000);
    expect(healthTrend?.currentMinor).toBe(65000);
  });

  it('exports and restores full ZIP archive with moduleTables, receipts, and FTS5 rebuild', async () => {
    const accounts = await getActiveAccounts();
    const categories = await getActiveCategories('expense');

    const savedKey = await writeManagedAttachmentBytes(
      'attachments/01BAKERY.jpg',
      new Uint8Array([0xff, 0xd8, 0xff, 0xd9])
    );
    expect(savedKey).toBe('attachments/01BAKERY.jpg');

    const txCreated = await createTransaction({
      type: 'expense',
      amountMinor: 42000,
      accountId: accounts[0].id,
      categoryId: categories[0].id,
      note: 'Restored bakery order #treats',
      attachmentUri: savedKey,
    });

    const zipExport = await exportZipBackup();
    expect(zipExport.attachmentCount).toBe(1);
    const sharedUri = __getLastSharedUri();
    expect(sharedUri).toBeTruthy();

    const zipBytes = await new File(sharedUri!).bytes();

    // Wipe DB + filesystem cleanly before restoring from ZIP
    moduleRegistry.clear();
    __resetTestDatabases();
    __resetTestFilesystem();
    resetDatabaseClientForTests();
    unwireModules?.();
    unwireModules = registerModules();
    await initializeDatabase();

    const dryRun = parseAndSummarizeBackupBytes(
      zipBytes,
      'ledger-archive.zip',
      moduleRegistry.getBackupTableContributors()
    );
    expect(dryRun.ok).toBe(true);
    if (!dryRun.ok) {
      return;
    }
    expect(dryRun.summary.bundledAttachmentCount).toBe(1);

    await commitBackupRestore(dryRun.payload, dryRun.bundledAttachments);

    const searchRes = await searchLedgerTransactions({ query: 'bakery', datePreset: 'all' });
    expect(searchRes.totalCount).toBe(1);
    expect(searchRes.items[0]?.id).toBe(txCreated.id);

    const restoredTags = await getTagsForTransaction(txCreated.id);
    expect(restoredTags.map((t) => t.name)).toEqual(['treats']);

    const restoredBytes = await readManagedAttachmentBytes('attachments/01BAKERY.jpg');
    expect(restoredBytes?.bytes).toEqual(new Uint8Array([0xff, 0xd8, 0xff, 0xd9]));

    // Orphan cleanup leaves referenced attachment intact and removes unreferenced files
    await writeManagedAttachmentBytes('attachments/01ORPHAN.jpg', new Uint8Array([1, 2, 3]));
    const removed = await cleanupUnusedReceiptFiles();
    expect(removed).toBe(1);
    expect(await readManagedAttachmentBytes('attachments/01BAKERY.jpg')).not.toBeNull();
  });
});
