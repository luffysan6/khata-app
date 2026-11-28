import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { parseMoneyInputToMinor, recordDiagnostic, type PickerOption } from '@/core';
import { getActiveAccounts, type AccountRow } from '@/modules/accounts';
import { getActiveCategories, type CategoryRow } from '@/modules/categories';
import { getSplitSummariesForTransactions } from '@/modules/splits';
import { getActiveTags, getTagsMapForTransactions, type TagRow } from '@/modules/tags';
import type {
  SearchDatePreset,
  SearchTransactionsFilter,
  SearchTransactionsResult,
  TransactionSource,
  TransactionType,
} from '../schema';
import { searchLedgerTransactions } from '../service';

export const DATE_PRESET_LABELS: Record<SearchDatePreset, string> = {
  all: 'All time',
  this_month: 'This month',
  last_30_days: 'Last 30 days',
  last_3_months: 'Last 3 months',
  this_year: 'This year',
};

export const SOURCE_OPTIONS: ReadonlyArray<{ id: TransactionSource | '__all__'; label: string }> = [
  { id: '__all__', label: 'All sources' },
  { id: 'app', label: 'App' },
  { id: 'notification', label: 'Notification' },
  { id: 'recurring', label: 'Recurring' },
  { id: 'import', label: 'Import' },
];

const PAGE_SIZE = 50;

export function useSearchController() {
  const router = useRouter();

  const [query, setQuery] = useState('');
  const [datePreset, setDatePreset] = useState<SearchDatePreset>('all');
  const [typeFilter, setTypeFilter] = useState<TransactionType | null>(null);
  const [accountId, setAccountId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [tagId, setTagId] = useState<string | null>(null);
  const [source, setSource] = useState<TransactionSource | null>(null);
  const [minRupees, setMinRupees] = useState('');
  const [maxRupees, setMaxRupees] = useState('');
  const [hasAttachmentOnly, setHasAttachmentOnly] = useState(false);
  const [needsReviewOnly, setNeedsReviewOnly] = useState(false);
  const [excludeReimbursable, setExcludeReimbursable] = useState(false);

  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [tags, setTags] = useState<TagRow[]>([]);
  const [tagNamesByTx, setTagNamesByTx] = useState<Map<string, string[]>>(new Map());
  const [splitSummariesByTx, setSplitSummariesByTx] = useState<Map<string, string>>(new Map());
  const [result, setResult] = useState<SearchTransactionsResult>({
    items: [],
    totalCount: 0,
    incomeMinor: 0,
    expenseMinor: 0,
    netMinor: 0,
    hasMore: false,
  });
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [facetsOpen, setFacetsOpen] = useState(false);
  const [pickerMode, setPickerMode] = useState<
    'date' | 'account' | 'category' | 'tag' | 'source' | null
  >(null);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const activeFilter: SearchTransactionsFilter = useMemo(
    () => ({
      query,
      datePreset,
      type: typeFilter,
      accountId,
      categoryId,
      tagId,
      source,
      minAmountMinor: minRupees.trim() ? parseMoneyInputToMinor(minRupees) : null,
      maxAmountMinor: maxRupees.trim() ? parseMoneyInputToMinor(maxRupees) : null,
      hasAttachmentOnly,
      needsReviewOnly,
      excludeReimbursable,
      limit: PAGE_SIZE,
    }),
    [
      query,
      datePreset,
      typeFilter,
      accountId,
      categoryId,
      tagId,
      source,
      minRupees,
      maxRupees,
      hasAttachmentOnly,
      needsReviewOnly,
      excludeReimbursable,
    ]
  );

  const loadMetadata = useCallback(async () => {
    const [accs, cats, activeTags] = await Promise.all([
      getActiveAccounts(),
      getActiveCategories(),
      getActiveTags(),
    ]);
    setAccounts(accs);
    setCategories(cats);
    setTags(activeTags);
  }, []);

  const runSearch = useCallback(
    async (offset: number, append: boolean) => {
      try {
        setErrorMessage(null);
        const res = await searchLedgerTransactions({ ...activeFilter, offset });
        const txIds = res.items.map((i) => i.id);
        const [tagMap, splitMap] = await Promise.all([
          getTagsMapForTransactions(txIds),
          getSplitSummariesForTransactions(txIds),
        ]);

        setTagNamesByTx((prev) => {
          const next = append ? new Map(prev) : new Map<string, string[]>();
          for (const [txId, list] of tagMap.entries()) {
            next.set(
              txId,
              list.map((t) => t.name)
            );
          }
          return next;
        });

        setSplitSummariesByTx((prev) => {
          const next = append ? new Map(prev) : new Map<string, string>();
          for (const [txId, summary] of splitMap.entries()) {
            next.set(txId, summary.summaryText);
          }
          return next;
        });

        setResult((prev) =>
          append ? { ...res, items: [...prev.items, ...res.items] } : res
        );
      } catch (err: unknown) {
        setErrorMessage(recordDiagnostic('search.query', err));
      }
    },
    [activeFilter]
  );

  useFocusEffect(
    useCallback(() => {
      loadMetadata().catch((err: unknown) => {
        setErrorMessage(recordDiagnostic('search.metadata', err));
      });
      runSearch(0, false);
    }, [loadMetadata, runSearch])
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      runSearch(0, false);
    }, 120);
    return () => clearTimeout(timer);
  }, [runSearch]);

  const handleLoadMore = async () => {
    if (!result.hasMore || loadingMore) {
      return;
    }
    setLoadingMore(true);
    try {
      await runSearch(result.items.length, true);
    } finally {
      setLoadingMore(false);
    }
  };

  const clearFilters = () => {
    setQuery('');
    setDatePreset('all');
    setTypeFilter(null);
    setAccountId(null);
    setCategoryId(null);
    setTagId(null);
    setSource(null);
    setMinRupees('');
    setMaxRupees('');
    setHasAttachmentOnly(false);
    setNeedsReviewOnly(false);
    setExcludeReimbursable(false);
  };

  const hasFilters = Boolean(
    query.trim() ||
      datePreset !== 'all' ||
      typeFilter ||
      accountId ||
      categoryId ||
      tagId ||
      source ||
      minRupees.trim() ||
      maxRupees.trim() ||
      hasAttachmentOnly ||
      needsReviewOnly ||
      excludeReimbursable
  );

  const pickerOptions: PickerOption[] = useMemo(() => {
    if (pickerMode === 'date') {
      return (Object.keys(DATE_PRESET_LABELS) as SearchDatePreset[]).map((key) => ({
        id: key,
        label: DATE_PRESET_LABELS[key],
      }));
    }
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
    if (pickerMode === 'source') {
      return SOURCE_OPTIONS.map((s) => ({ id: s.id, label: s.label }));
    }
    return [];
  }, [pickerMode, accounts, categories, tags]);

  const handleSelectPicker = (id: string) => {
    const val = id === '__all__' ? null : id;
    if (pickerMode === 'date') {
      setDatePreset(id as SearchDatePreset);
    } else if (pickerMode === 'account') {
      setAccountId(val);
    } else if (pickerMode === 'category') {
      setCategoryId(val);
    } else if (pickerMode === 'tag') {
      setTagId(val);
    } else if (pickerMode === 'source') {
      setSource(val as TransactionSource | null);
    }
  };

  return {
    router,
    query,
    setQuery,
    datePreset,
    typeFilter,
    setTypeFilter,
    accountId,
    categoryId,
    tagId,
    source,
    minRupees,
    setMinRupees,
    maxRupees,
    setMaxRupees,
    hasAttachmentOnly,
    setHasAttachmentOnly,
    needsReviewOnly,
    setNeedsReviewOnly,
    excludeReimbursable,
    setExcludeReimbursable,
    selectedTagName: tags.find((t) => t.id === tagId)?.name ?? null,
    selectedAccountName: accounts.find((a) => a.id === accountId)?.name ?? null,
    selectedCategoryName: categories.find((c) => c.id === categoryId)?.name ?? null,
    tagNamesByTx,
    splitSummariesByTx,
    result,
    errorMessage,
    facetsOpen,
    setFacetsOpen,
    pickerMode,
    setPickerMode,
    pickerOptions,
    previewUri,
    setPreviewUri,
    hasFilters,
    clearFilters,
    handleLoadMore,
    handleSelectPicker,
  };
}
