import { addMonths, subMonths } from 'date-fns';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { eventBus, nowMs, recordDiagnostic, type PickerOption } from '@/core';
import { getActiveAccounts, type AccountRow } from '@/modules/accounts';
import { getActiveCategories, type CategoryRow } from '@/modules/categories';
import { getSplitSummariesForTransactions } from '@/modules/splits';
import { getActiveTags, getTagsMapForTransactions, type TagRow } from '@/modules/tags';
import type { LedgerFilter } from '../schema';
import { buildLedgerListItems, getLedgerMonthData, type LedgerMonthData } from '../service';

export function useLedgerController() {
  const router = useRouter();
  const params = useLocalSearchParams<{ accountId?: string }>();

  const [monthMs, setMonthMs] = useState<number>(() => nowMs());
  const [filter, setFilter] = useState<LedgerFilter>(() =>
    params.accountId ? { accountId: params.accountId } : {}
  );
  const [monthData, setMonthData] = useState<LedgerMonthData>({
    summary: { incomeMinor: 0, expenseMinor: 0, netMinor: 0 },
    needsReviewCount: 0,
    items: [],
  });
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [tags, setTags] = useState<TagRow[]>([]);
  const [tagNamesByTx, setTagNamesByTx] = useState<Map<string, string[]>>(new Map());
  const [splitSummariesByTx, setSplitSummariesByTx] = useState<Map<string, string>>(new Map());
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pickerMode, setPickerMode] = useState<'account' | 'category' | 'tag' | null>(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setLoadError(null);
      const [data, accs, cats, activeTags] = await Promise.all([
        getLedgerMonthData(monthMs, filter),
        getActiveAccounts(),
        getActiveCategories(),
        getActiveTags(),
      ]);
      const txIds = data.items.map((i) => i.id);
      const [tagMap, splitMap] = await Promise.all([
        getTagsMapForTransactions(txIds),
        getSplitSummariesForTransactions(txIds),
      ]);
      const nextNames = new Map<string, string[]>();
      for (const [txId, list] of tagMap.entries()) {
        nextNames.set(
          txId,
          list.map((t) => t.name)
        );
      }
      const nextSplitSummaries = new Map<string, string>();
      for (const [txId, summary] of splitMap.entries()) {
        nextSplitSummaries.set(txId, summary.summaryText);
      }

      setMonthData(data);
      setAccounts(accs);
      setCategories(cats);
      setTags(activeTags);
      setTagNamesByTx(nextNames);
      setSplitSummariesByTx(nextSplitSummaries);
    } catch (err: unknown) {
      setLoadError(recordDiagnostic('ledger.load', err));
    }
  }, [monthMs, filter]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  useEffect(() => {
    if (params.accountId) {
      setFilter({ accountId: params.accountId });
    }
  }, [params.accountId]);

  useEffect(() => {
    const unsubs = [
      eventBus.on('transaction.created', loadAll),
      eventBus.on('transaction.updated', loadAll),
      eventBus.on('transaction.deleted', loadAll),
      eventBus.on('transactions.bulkChanged', loadAll),
      eventBus.on('account.updated', loadAll),
      eventBus.on('tag.updated', loadAll),
    ];
    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [loadAll]);

  const listRows = useMemo(() => buildLedgerListItems(monthData.items), [monthData.items]);

  const selectedAccountName = useMemo(
    () => accounts.find((a) => a.id === filter.accountId)?.name ?? null,
    [accounts, filter.accountId]
  );
  const selectedCategoryName = useMemo(
    () => categories.find((c) => c.id === filter.categoryId)?.name ?? null,
    [categories, filter.categoryId]
  );
  const selectedTagName = useMemo(
    () => tags.find((t) => t.id === filter.tagId)?.name ?? null,
    [tags, filter.tagId]
  );

  const pickerOptions: PickerOption[] = useMemo(() => {
    if (pickerMode === 'account') {
      return [
        { id: '__all__', label: 'All accounts' },
        ...accounts.map((a) => ({ id: a.id, label: a.name, meta: a.type.toUpperCase() })),
      ];
    }
    if (pickerMode === 'category') {
      return [
        { id: '__all__', label: 'All categories' },
        ...categories.map((c) => ({
          id: c.id,
          label: c.name,
          dotColor: c.color,
          meta: c.kind === 'income' ? 'Income' : 'Expense',
        })),
      ];
    }
    if (pickerMode === 'tag') {
      return [
        { id: '__all__', label: 'All tags' },
        ...tags.map((t) => ({
          id: t.id,
          label: `#${t.name}`,
          dotColor: t.color,
          meta: t.reimbursable ? 'Reimbursable' : undefined,
        })),
      ];
    }
    return [];
  }, [pickerMode, accounts, categories, tags]);

  const hasActiveFilter = Boolean(
    filter.accountId || filter.categoryId || filter.tagId || filter.needsReviewOnly
  );

  const prevMonth = useCallback(() => setMonthMs((prev) => subMonths(prev, 1).getTime()), []);
  const nextMonth = useCallback(() => setMonthMs((prev) => addMonths(prev, 1).getTime()), []);

  const handleSelectPicker = useCallback(
    (id: string) => {
      const resolved = id === '__all__' ? null : id;
      if (pickerMode === 'account') {
        setFilter((prev) => ({ ...prev, accountId: resolved }));
      } else if (pickerMode === 'category') {
        setFilter((prev) => ({ ...prev, categoryId: resolved }));
      } else if (pickerMode === 'tag') {
        setFilter((prev) => ({ ...prev, tagId: resolved }));
      }
    },
    [pickerMode]
  );

  return {
    router,
    monthMs,
    prevMonth,
    nextMonth,
    filter,
    setFilter,
    monthData,
    listRows,
    tagNamesByTx,
    splitSummariesByTx,
    loadError,
    pickerMode,
    setPickerMode,
    pickerOptions,
    selectedAccountName,
    selectedCategoryName,
    selectedTagName,
    hasActiveFilter,
    previewUri,
    setPreviewUri,
    handleSelectPicker,
  };
}
