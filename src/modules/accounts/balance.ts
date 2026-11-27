export interface BalanceTransactionSlice {
  type: 'expense' | 'income' | 'transfer';
  amountMinor: number;
  accountId: string;
  toAccountId: string | null;
}

/**
 * Computes an account's current integer balance (minor units) from its opening balance
 * and all non-deleted transactions touching it. Never stores derived balances.
 */
export function computeAccountBalanceMinor(
  accountId: string,
  openingBalanceMinor: number,
  txs: readonly BalanceTransactionSlice[]
): number {
  let balance = openingBalanceMinor;

  for (const tx of txs) {
    if (tx.type === 'income' && tx.accountId === accountId) {
      balance += tx.amountMinor;
    } else if (tx.type === 'expense' && tx.accountId === accountId) {
      balance -= tx.amountMinor;
    } else if (tx.type === 'transfer') {
      if (tx.accountId === accountId) {
        balance -= tx.amountMinor;
      }
      if (tx.toAccountId === accountId) {
        balance += tx.amountMinor;
      }
    }
  }

  return balance;
}
