import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import {
  eventBus,
  nowMs,
  parseMoneyInputToMinor,
  recordDiagnostic,
  startOfMonthMs,
  useUndoStore,
} from '@/core';
import { getActiveCategories, type CategoryRow } from '@/modules/categories';
import type { BudgetProgressItem } from '../progress';
import {
  deleteBudget,
  getMonthlyBudgetsOverview,
  restoreBudget,
  upsertBudget,
  type MonthlyBudgetsOverview,
} from '../service';

function minorToInputText(minor: number): string {
  const whole = Math.trunc(minor / 100);
  const frac = Math.abs(minor % 100);
  return frac === 0 ? String(whole) : `${whole}.${String(frac).padStart(2, '0')}`;
}

export function useBudgetsController() {
  const showUndo = useUndoStore((s) => s.showUndo);

  const [monthMs, setMonthMs] = useState(() => startOfMonthMs(nowMs()));
  const [overview, setOverview] = useState<MonthlyBudgetsOverview>({
    items: [],
    totalLimitMinor: 0,
    totalSpentMinor: 0,
    totalRemainingMinor: 0,
  });
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BudgetProgressItem | null>(null);
  const [categoryId, setCategoryId] = useState('');
  const [amountText, setAmountText] = useState('');
  const [rollover, setRollover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [nextOverview, cats] = await Promise.all([
        getMonthlyBudgetsOverview(monthMs),
        getActiveCategories('expense'),
      ]);
      setOverview(nextOverview);
      setCategories(cats);
      setErrorMessage(null);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('budgets.load', err));
    }
  }, [monthMs]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  useEffect(() => {
    const refresh = () => void loadData();
    const unsubs = [
      eventBus.on('transaction.created', refresh),
      eventBus.on('transaction.updated', refresh),
      eventBus.on('transaction.deleted', refresh),
      eventBus.on('budget.updated', refresh),
      eventBus.on('transactions.bulkChanged', refresh),
      eventBus.on('settings.updated', refresh),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const openCreate = useCallback(() => {
    const budgetedIds = new Set(overview.items.map((i) => i.categoryId));
    const firstAvailable = categories.find((c) => !budgetedIds.has(c.id)) ?? categories[0];
    setEditingItem(null);
    setCategoryId(firstAvailable?.id ?? '');
    setAmountText('');
    setRollover(false);
    setFormError(null);
    setSheetOpen(true);
  }, [categories, overview.items]);

  const openEdit = useCallback((item: BudgetProgressItem) => {
    setEditingItem(item);
    setCategoryId(item.categoryId);
    setAmountText(minorToInputText(item.baseLimitMinor));
    setRollover(item.rollover);
    setFormError(null);
    setSheetOpen(true);
  }, []);

  const handleSave = useCallback(async () => {
    const minor = parseMoneyInputToMinor(amountText);
    if (!categoryId) {
      setFormError('Select a category');
      return;
    }
    if (!minor || minor <= 0) {
      setFormError('Enter a limit greater than zero');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await upsertBudget({ categoryId, amountMinor: minor, rollover });
      setSheetOpen(false);
      await loadData();
    } catch (err: unknown) {
      setFormError(recordDiagnostic('budgets.save', err));
    } finally {
      setSaving(false);
    }
  }, [amountText, categoryId, loadData, rollover]);

  const handleDelete = useCallback(async () => {
    if (!editingItem) {
      return;
    }
    const id = editingItem.id;
    setSaving(true);
    try {
      const removed = await deleteBudget(id);
      setSheetOpen(false);
      if (removed) {
        await loadData();
        showUndo('Budget deleted', async () => {
          await restoreBudget(id);
          await loadData();
        });
      }
    } catch (err: unknown) {
      setFormError(recordDiagnostic('budgets.delete', err));
    } finally {
      setSaving(false);
    }
  }, [editingItem, loadData, showUndo]);

  return {
    monthMs,
    setMonthMs,
    overview,
    categories,
    errorMessage,
    sheetOpen,
    setSheetOpen,
    editingItem,
    categoryId,
    setCategoryId,
    amountText,
    setAmountText,
    rollover,
    setRollover,
    saving,
    formError,
    openCreate,
    openEdit,
    handleSave,
    handleDelete,
  };
}
