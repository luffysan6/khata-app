import { and, asc, eq, isNotNull, isNull, sql } from 'drizzle-orm';

import {
  accounts,
  db,
  transactions,
  type AccountRow,
  type NewAccountRow,
} from '@/core';

export async function listActiveAccounts(): Promise<AccountRow[]> {
  return db
    .select()
    .from(accounts)
    .where(and(isNull(accounts.deletedAt), eq(accounts.archived, false)))
    .orderBy(asc(accounts.sort), asc(accounts.name));
}

export async function listAllAccounts(includeArchived: boolean): Promise<AccountRow[]> {
  const conditions = [isNull(accounts.deletedAt)];
  if (!includeArchived) {
    conditions.push(eq(accounts.archived, false));
  }
  return db
    .select()
    .from(accounts)
    .where(and(...conditions))
    .orderBy(asc(accounts.archived), asc(accounts.sort), asc(accounts.name));
}

/**
 * Computes net transaction deltas per account directly in SQLite instead of loading raw transaction rows.
 */
export async function getAccountNetDeltasByAccountId(): Promise<Map<string, number>> {
  const [primaryRows, incomingTransferRows] = await Promise.all([
    db
      .select({
        accountId: transactions.accountId,
        netMinor: sql<number>`coalesce(sum(case when ${transactions.type} = 'income' then ${transactions.amountMinor} else -${transactions.amountMinor} end), 0)`,
      })
      .from(transactions)
      .where(isNull(transactions.deletedAt))
      .groupBy(transactions.accountId),
    db
      .select({
        accountId: transactions.toAccountId,
        incomingMinor: sql<number>`coalesce(sum(${transactions.amountMinor}), 0)`,
      })
      .from(transactions)
      .where(
        and(
          isNull(transactions.deletedAt),
          eq(transactions.type, 'transfer'),
          isNotNull(transactions.toAccountId)
        )
      )
      .groupBy(transactions.toAccountId),
  ]);

  const deltas = new Map<string, number>();
  for (const row of primaryRows) {
    deltas.set(row.accountId, (deltas.get(row.accountId) ?? 0) + (Number(row.netMinor) || 0));
  }
  for (const row of incomingTransferRows) {
    if (row.accountId) {
      deltas.set(
        row.accountId,
        (deltas.get(row.accountId) ?? 0) + (Number(row.incomingMinor) || 0)
      );
    }
  }
  return deltas;
}

export async function findAccountById(id: string): Promise<AccountRow | null> {
  const rows = await db
    .select()
    .from(accounts)
    .where(and(eq(accounts.id, id), isNull(accounts.deletedAt)))
    .limit(1);
  return rows[0] ?? null;
}

export async function getNextAccountSort(): Promise<number> {
  const rows = await db
    .select({ maxSort: sql<number>`coalesce(max(${accounts.sort}), 0)` })
    .from(accounts)
    .where(isNull(accounts.deletedAt));
  return Number(rows[0]?.maxSort ?? 0) + 1;
}

export async function insertAccountRow(row: NewAccountRow): Promise<void> {
  await db.insert(accounts).values(row);
}

export async function updateAccountRow(
  id: string,
  patch: Partial<NewAccountRow>
): Promise<void> {
  await db
    .update(accounts)
    .set(patch)
    .where(and(eq(accounts.id, id), isNull(accounts.deletedAt)));
}
