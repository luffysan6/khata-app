import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import {
  eventBus,
  formatMoney,
  nowMs,
  parseMoneyInputToMinor,
  recordDiagnostic,
  useUndoStore,
} from '@/core';
import { getActiveAccounts, type AccountRow } from '@/modules/accounts';
import { getActiveCategories, type CategoryRow } from '@/modules/categories';
import type { TransactionType } from '@/modules/transactions';
import type { RecurringInterval, RecurringMode, RecurringRuleListItem } from '../schema';
import {
  createRecurringRule,
  deleteRecurringRule,
  getRecurringRulesList,
  materializeDueRecurringRules,
  recordDueReminder,
  restoreRecurringRule,
  skipDueReminder,
  updateRecurringRule,
} from '../service';

export type RecurringPickerKind = 'account' | 'toAccount' | 'category' | null;

export interface RecurringFormState {
  editingId: string | null;
  type: TransactionType;
  amountText: string;
  accountId: string;
  toAccountId: string | null;
  categoryId: string | null;
  note: string;
  interval: RecurringInterval;
  nextDue: number;
  mode: RecurringMode;
  active: boolean;
}

function minorToInputText(minor: number): string {
  const whole = Math.trunc(minor / 100);
  const frac = Math.abs(minor % 100);
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, '0')}`;
}

export function useRecurringController() {
  const showUndo = useUndoStore((s) => s.showUndo);

  const [rules, setRules] = useState<RecurringRuleListItem[]>([]);
  const [dueReminders, setDueReminders] = useState<RecurringRuleListItem[]>([]);
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [sheetVisible, setSheetVisible] = useState(false);
  const [pickerKind, setPickerKind] = useState<RecurringPickerKind>(null);
  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState<RecurringFormState>(() => ({
    editingId: null,
    type: 'expense',
    amountText: '',
    accountId: '',
    toAccountId: null,
    categoryId: null,
    note: '',
    interval: 'monthly',
    nextDue: nowMs(),
    mode: 'auto_post',
    active: true,
  }));

  const loadAll = useCallback(async () => {
    try {
      await materializeDueRecurringRules();
      const [list, accs, cats] = await Promise.all([
        getRecurringRulesList(),
        getActiveAccounts(),
        getActiveCategories(),
      ]);
      setRules(list.rules);
      setDueReminders(list.dueReminders);
      setAccounts(accs);
      setCategories(cats);
      setErrorMessage(null);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('recurring.load', err));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadAll();
    }, [loadAll])
  );

  useEffect(() => {
    return eventBus.on('transactions.bulkChanged', () => {
      void loadAll();
    });
  }, [loadAll]);

  const openCreate = useCallback(() => {
    const defaultAcc = accounts[0]?.id ?? '';
    const secondAcc = accounts[1]?.id ?? null;
    const defaultCat = categories.find((c) => c.kind === 'expense')?.id ?? null;
    setForm({
      editingId: null,
      type: 'expense',
      amountText: '',
      accountId: defaultAcc,
      toAccountId: secondAcc,
      categoryId: defaultCat,
      note: '',
      interval: 'monthly',
      nextDue: nowMs(),
      mode: 'auto_post',
      active: true,
    });
    setFormError(null);
    setSheetVisible(true);
  }, [accounts, categories]);

  const openEdit = useCallback((item: RecurringRuleListItem) => {
    setForm({
      editingId: item.id,
      type: item.type,
      amountText: minorToInputText(item.amountMinor),
      accountId: item.accountId,
      toAccountId: item.toAccountId,
      categoryId: item.categoryId,
      note: item.note,
      interval: item.interval,
      nextDue: item.nextDue,
      mode: item.mode,
      active: item.active,
    });
    setFormError(null);
    setSheetVisible(true);
  }, []);

  const setFormType = useCallback(
    (nextType: TransactionType) => {
      setForm((prev) => {
        const nextCat =
          nextType === 'transfer'
            ? null
            : categories.find((c) => c.kind === nextType)?.id ?? null;
        const nextTo =
          nextType === 'transfer'
            ? prev.toAccountId && prev.toAccountId !== prev.accountId
              ? prev.toAccountId
              : accounts.find((a) => a.id !== prev.accountId)?.id ?? null
            : prev.toAccountId;
        return {
          ...prev,
          type: nextType,
          categoryId: nextCat,
          toAccountId: nextTo,
        };
      });
    },
    [accounts, categories]
  );

  const handleSave = useCallback(async () => {
    const minor = parseMoneyInputToMinor(form.amountText);
    if (!minor || minor <= 0) {
      setFormError('Enter a valid amount greater than zero');
      return;
    }
    if (!form.accountId) {
      setFormError('Select an account');
      return;
    }
    if (form.type === 'transfer' && (!form.toAccountId || form.toAccountId === form.accountId)) {
      setFormError('Select a different destination account');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        type: form.type,
        amountMinor: minor,
        accountId: form.accountId,
        toAccountId: form.type === 'transfer' ? form.toAccountId : null,
        categoryId: form.type === 'transfer' ? null : form.categoryId,
        note: form.note.trim(),
        interval: form.interval,
        nextDue: form.nextDue,
        mode: form.mode,
        active: form.active,
      };
      if (form.editingId) {
        await updateRecurringRule(form.editingId, payload);
      } else {
        await createRecurringRule(payload);
      }
      setSheetVisible(false);
      await loadAll();
    } catch (err: unknown) {
      setFormError(recordDiagnostic('recurring.save', err));
    } finally {
      setSaving(false);
    }
  }, [form, loadAll]);

  const handleDelete = useCallback(async () => {
    const id = form.editingId;
    if (!id) {
      return;
    }
    setSaving(true);
    try {
      const removed = await deleteRecurringRule(id);
      setSheetVisible(false);
      if (removed) {
        await loadAll();
        showUndo('Recurring rule deleted', async () => {
          await restoreRecurringRule(id);
          await loadAll();
        });
      }
    } catch (err: unknown) {
      setFormError(recordDiagnostic('recurring.delete', err));
    } finally {
      setSaving(false);
    }
  }, [form.editingId, loadAll, showUndo]);

  const handleRecordDue = useCallback(
    async (item: RecurringRuleListItem) => {
      try {
        await recordDueReminder(item.id);
        await loadAll();
        showUndo(`Recorded ${formatMoney(item.amountMinor)}`, () => loadAll(), {
          durationMs: 3000,
        });
      } catch (err: unknown) {
        setErrorMessage(recordDiagnostic('recurring.recordDue', err));
      }
    },
    [loadAll, showUndo]
  );

  const handleSkipDue = useCallback(
    async (item: RecurringRuleListItem) => {
      try {
        await skipDueReminder(item.id);
        await loadAll();
      } catch (err: unknown) {
        setErrorMessage(recordDiagnostic('recurring.skipDue', err));
      }
    },
    [loadAll]
  );

  return {
    rules,
    dueReminders,
    accounts,
    categories,
    errorMessage,
    sheetVisible,
    setSheetVisible,
    pickerKind,
    setPickerKind,
    datePickerVisible,
    setDatePickerVisible,
    saving,
    formError,
    form,
    setForm,
    setFormType,
    openCreate,
    openEdit,
    handleSave,
    handleDelete,
    handleRecordDue,
    handleSkipDue,
  };
}
