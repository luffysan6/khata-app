import * as Haptics from 'expo-haptics';

import { initializeDatabase, recordDiagnostic } from '@/core';
import { getActiveAccounts, type AccountRow } from '@/modules/accounts';
import { getCategoriesMostUsedFirst, type CategoryRow } from '@/modules/categories';
import {
  getLastAccountByType,
  getStayOpenAfterSave,
  setLastAccountForType,
} from '@/modules/settings';
import {
  createTransaction,
  getLastUsedAccountId,
  type CreateTransactionInput,
  type TransactionRow,
  type TransactionType,
} from '@/modules/transactions';

export interface CaptureContextData {
  accounts: AccountRow[];
  expenseCategories: CategoryRow[];
  incomeCategories: CategoryRow[];
  defaultAccountId: string | null;
  defaultAccountsByType: Partial<Record<TransactionType, string>>;
  defaultToAccountId: string | null;
  stayOpenAfterSave: boolean;
}

export async function loadCaptureContext(): Promise<CaptureContextData> {
  await initializeDatabase();
  const [
    accounts,
    expenseCategories,
    incomeCategories,
    lastAccountId,
    lastByType,
    stayOpenAfterSave,
  ] = await Promise.all([
    getActiveAccounts(),
    getCategoriesMostUsedFirst('expense'),
    getCategoriesMostUsedFirst('income'),
    getLastUsedAccountId(),
    getLastAccountByType(),
    getStayOpenAfterSave(),
  ]);

  const activeAccountIds = new Set(accounts.map((a) => a.id));
  const validLastAccount =
    lastAccountId && activeAccountIds.has(lastAccountId) ? lastAccountId : null;
  const fallbackAccountId = validLastAccount ?? accounts[0]?.id ?? null;

  const resolveTypeDefault = (txType: TransactionType): string | undefined => {
    const saved = lastByType[txType];
    if (saved && activeAccountIds.has(saved)) {
      return saved;
    }
    return fallbackAccountId ?? undefined;
  };

  const defaultAccountsByType: Partial<Record<TransactionType, string>> = {
    expense: resolveTypeDefault('expense'),
    income: resolveTypeDefault('income'),
    transfer: resolveTypeDefault('transfer'),
  };

  const defaultAccountId = defaultAccountsByType.expense ?? fallbackAccountId;
  const defaultToAccountId =
    accounts.find((a) => a.id !== defaultAccountId)?.id ?? null;

  return {
    accounts,
    expenseCategories,
    incomeCategories,
    defaultAccountId,
    defaultAccountsByType,
    defaultToAccountId,
    stayOpenAfterSave,
  };
}

export async function saveCapturedTransaction(
  input: CreateTransactionInput
): Promise<TransactionRow> {
  const row = await createTransaction({
    ...input,
    source: 'app',
  });
  await setLastAccountForType(input.type, input.accountId).catch((err: unknown) => {
    recordDiagnostic('capture.lastAccountByType', err);
  });
  await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => undefined
  );
  return row;
}

export type { TransactionType };
