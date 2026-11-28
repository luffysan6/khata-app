import { count, isNull } from 'drizzle-orm';

import { createId, eventBus, initializeDatabase, nowMs, sumMinor, type AppDatabase } from '@/core';
import { accounts, type NewAccountRow } from './db';
import {
  findAccountById,
  getAccountNetDeltasByAccountId,
  getNextAccountSort,
  insertAccountRow,
  listActiveAccounts,
  listAllAccounts,
  updateAccountRow,
} from './repo';
import {
  upsertAccountInputSchema,
  type AccountRow,
  type AccountWithBalance,
  type UpsertAccountInput,
} from './schema';

export const SEED_ACCOUNTS: ReadonlyArray<{
  name: string;
  type: 'cash' | 'bank' | 'upi' | 'card';
  sort: number;
}> = [
  { name: 'Cash', type: 'cash', sort: 1 },
  { name: 'UPI', type: 'upi', sort: 2 },
];

export async function seedAccountsIfEmpty(database: unknown): Promise<void> {
  const db = database as AppDatabase;
  const [{ value }] = await db
    .select({ value: count() })
    .from(accounts)
    .where(isNull(accounts.deletedAt));

  if (value > 0) {
    return;
  }

  const ts = nowMs();
  const rows: NewAccountRow[] = SEED_ACCOUNTS.map((item) => ({
    id: createId(ts),
    name: item.name,
    type: item.type,
    openingBalanceMinor: 0,
    archived: false,
    sort: item.sort,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  }));
  await db.insert(accounts).values(rows);
}

export function getActiveAccounts(): Promise<AccountRow[]> {
  return listActiveAccounts();
}

export function getAccountById(id: string): Promise<AccountRow | null> {
  return findAccountById(id);
}

export async function getAccountsWithBalances(
  includeArchived: boolean = false
): Promise<{ accounts: AccountWithBalance[]; totalActiveMinor: number }> {
  await initializeDatabase();
  const [accountRows, netDeltas] = await Promise.all([
    listAllAccounts(includeArchived),
    getAccountNetDeltasByAccountId(),
  ]);

  const enriched: AccountWithBalance[] = accountRows.map((acc) => ({
    id: acc.id,
    name: acc.name,
    type: acc.type,
    openingBalanceMinor: acc.openingBalanceMinor,
    balanceMinor: acc.openingBalanceMinor + (netDeltas.get(acc.id) ?? 0),
    archived: acc.archived,
    sort: acc.sort,
  }));

  const totalActiveMinor = sumMinor(
    enriched.filter((a) => !a.archived).map((a) => a.balanceMinor)
  );

  return { accounts: enriched, totalActiveMinor };
}

export async function createAccount(rawInput: UpsertAccountInput): Promise<AccountRow> {
  await initializeDatabase();
  const input = upsertAccountInputSchema.parse(rawInput);
  const ts = nowMs();
  const sort = await getNextAccountSort();

  const row: AccountRow = {
    id: createId(ts),
    name: input.name,
    type: input.type,
    openingBalanceMinor: input.openingBalanceMinor,
    archived: false,
    sort,
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  };

  await insertAccountRow(row);
  await eventBus.emit('account.updated', { id: row.id });
  return row;
}

export async function updateAccount(
  id: string,
  rawInput: UpsertAccountInput
): Promise<AccountRow | null> {
  await initializeDatabase();
  const existing = await findAccountById(id);
  if (!existing) {
    return null;
  }

  const input = upsertAccountInputSchema.parse(rawInput);
  const ts = nowMs();
  await updateAccountRow(id, {
    name: input.name,
    type: input.type,
    openingBalanceMinor: input.openingBalanceMinor,
    updatedAt: ts,
  });

  await eventBus.emit('account.updated', { id });
  return {
    ...existing,
    name: input.name,
    type: input.type,
    openingBalanceMinor: input.openingBalanceMinor,
    updatedAt: ts,
  };
}

export async function setAccountArchived(
  id: string,
  archived: boolean
): Promise<boolean> {
  await initializeDatabase();
  const existing = await findAccountById(id);
  if (!existing) {
    return false;
  }
  await updateAccountRow(id, {
    archived,
    updatedAt: nowMs(),
  });
  await eventBus.emit('account.updated', { id });
  return true;
}
