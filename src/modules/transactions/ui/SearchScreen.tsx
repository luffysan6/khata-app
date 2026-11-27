import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BottomSheetModal,
  ImageViewerModal,
  PickerSheet,
  ScreenHeader,
  SegmentedControl,
  SheetHeader,
  formatDayHeader,
  formatMoney,
  parseMoneyInputToMinor,
  recordDiagnostic,
  useAppTheme,
  useCurrencyConfig,
  type PickerOption,
} from '@/core';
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
import { TransactionListRow } from './components/TransactionListRow';

const DATE_PRESET_LABELS: Record<SearchDatePreset, string> = {
  all: 'All time',
  this_month: 'This month',
  last_30_days: 'Last 30 days',
  last_3_months: 'Last 3 months',
  this_year: 'This year',
};

const TYPE_OPTIONS: ReadonlyArray<{ value: TransactionType | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

const SOURCE_OPTIONS: ReadonlyArray<{ id: TransactionSource | '__all__'; label: string }> = [
  { id: '__all__', label: 'All sources' },
  { id: 'app', label: 'App' },
  { id: 'notification', label: 'Notification' },
  { id: 'recurring', label: 'Recurring' },
  { id: 'import', label: 'Import' },
];

const PAGE_SIZE = 50;

export function SearchScreen() {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();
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
  const [pickerMode, setPickerMode] = useState<'date' | 'account' | 'category' | 'tag' | 'source' | null>(null);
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
          append
            ? {
                ...res,
                items: [...prev.items, ...res.items],
              }
            : res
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

  const selectedTagName = tags.find((t) => t.id === tagId)?.name ?? null;
  const selectedAccountName = accounts.find((a) => a.id === accountId)?.name ?? null;
  const selectedCategoryName = categories.find((c) => c.id === categoryId)?.name ?? null;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <ScreenHeader
        title="Search"
        onBack={() => router.back()}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => setFacetsOpen(true)}
            style={[styles.barBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Filters
            </Text>
          </Pressable>
        }
      />

      <View
        style={[
          styles.searchBarWrap,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <View
          style={[
            styles.inputBox,
            {
              minHeight: theme.touch.minTarget,
              paddingLeft: theme.spacing.md,
              borderRadius: theme.radius.compact,
              borderWidth: theme.touch.hairline,
              borderColor: theme.colors.border.hairline,
              backgroundColor: theme.colors.bg.subtle,
            },
          ]}
        >
          <MaterialIcons name="search" size={20} color={theme.colors.ink.muted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            autoFocus
            placeholder="Notes, categories, accounts"
            placeholderTextColor={theme.colors.ink.muted}
            returnKeyType="search"
            style={[
              theme.typography.body,
              styles.input,
              { color: theme.colors.ink.primary, marginLeft: theme.spacing.sm },
            ]}
          />
          {query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => setQuery('')}
              style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
            >
              <MaterialIcons name="close" size={18} color={theme.colors.ink.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View
        style={[
          styles.chipStrip,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            gap: theme.spacing.sm,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          hitSlop={{ top: 4, bottom: 4 }}
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => setPickerMode('date')}
          style={[
            styles.chip,
            {
              minHeight: 40,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.compact,
              borderWidth: datePreset !== 'all' ? 1.5 : theme.touch.hairline,
              borderColor:
                datePreset !== 'all' ? theme.colors.border.strong : theme.colors.border.hairline,
              backgroundColor:
                datePreset !== 'all' ? theme.colors.bg.surface : theme.colors.bg.subtle,
            },
          ]}
        >
          <Text
            style={[
              datePreset !== 'all' ? theme.typography.metaMedium : theme.typography.meta,
              { color: datePreset !== 'all' ? theme.colors.ink.primary : theme.colors.ink.secondary },
            ]}
          >
            {DATE_PRESET_LABELS[datePreset]}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          hitSlop={{ top: 4, bottom: 4 }}
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => setPickerMode('tag')}
          style={[
            styles.chip,
            {
              minHeight: 40,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.compact,
              borderWidth: tagId ? 1.5 : theme.touch.hairline,
              borderColor: tagId ? theme.colors.border.strong : theme.colors.border.hairline,
              backgroundColor: tagId ? theme.colors.bg.surface : theme.colors.bg.subtle,
            },
          ]}
        >
          <Text
            style={[
              tagId ? theme.typography.metaMedium : theme.typography.meta,
              { color: tagId ? theme.colors.ink.primary : theme.colors.ink.secondary },
            ]}
          >
            {selectedTagName ? `#${selectedTagName}` : 'All tags'}
          </Text>
        </Pressable>

        {hasFilters ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={{ top: 4, bottom: 4 }}
            android_ripple={{ color: theme.colors.ripple }}
            onPress={clearFilters}
            style={[styles.barBtn, { minHeight: 40, paddingHorizontal: theme.spacing.sm }]}
          >
            <Text style={[theme.typography.metaMedium, { color: theme.colors.accentInk }]}>
              Clear
            </Text>
          </Pressable>
        ) : null}
      </View>

      <View
        style={[
          styles.summaryRow,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
          {result.totalCount === 1 ? '1 match' : `${result.totalCount} matches`}
        </Text>
        <Text
          style={[
            theme.typography.meta,
            theme.typography.amountTabular,
            { color: theme.colors.ink.secondary },
          ]}
        >
          {`In ${formatMoney(result.incomeMinor)} · Out ${formatMoney(result.expenseMinor)}`}
        </Text>
      </View>

      {errorMessage ? (
        <Text
          style={[
            theme.typography.meta,
            { color: theme.colors.money.danger, paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.xs },
          ]}
        >
          {errorMessage}
        </Text>
      ) : null}

      <View style={styles.listWrap}>
        <FlashList
          data={result.items}
          keyExtractor={(item) => item.id}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          renderItem={({ item }) => (
            <TransactionListRow
              item={item}
              tagNames={tagNamesByTx.get(item.id)}
              splitSummary={splitSummariesByTx.get(item.id)}
              showDate
              dateLabel={formatDayHeader(item.occurredAt)}
              onPress={(id) => router.push(`/transaction/${id}`)}
              onPreviewImage={(uri) => setPreviewUri(uri)}
            />
          )}
          contentContainerStyle={{ paddingBottom: 32 }}
          ListEmptyComponent={
            <View style={{ padding: theme.spacing.xxl, alignItems: 'center' }}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                No matching entries
              </Text>
            </View>
          }
        />
      </View>

      <BottomSheetModal visible={facetsOpen} onClose={() => setFacetsOpen(false)} maxHeightPercent="88%">
        <SheetHeader title="Search filters" onClose={() => setFacetsOpen(false)} />

        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
            <SegmentedControl
              options={TYPE_OPTIONS}
              value={typeFilter ?? 'all'}
              onChange={(val) => setTypeFilter(val === 'all' ? null : val)}
            />

            <View style={[styles.amountRow, { gap: theme.spacing.sm }]}>
              <TextInput
                value={minRupees}
                onChangeText={setMinRupees}
                keyboardType="decimal-pad"
                placeholder={`Min ${currency.symbol.trim()}`}
                placeholderTextColor={theme.colors.ink.muted}
                style={[
                  theme.typography.body,
                  theme.typography.amountTabular,
                  styles.amountInput,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.md,
                    borderRadius: theme.radius.compact,
                    borderWidth: theme.touch.hairline,
                    borderColor: theme.colors.border.hairline,
                    backgroundColor: theme.colors.bg.subtle,
                    color: theme.colors.ink.primary,
                  },
                ]}
              />
              <TextInput
                value={maxRupees}
                onChangeText={setMaxRupees}
                keyboardType="decimal-pad"
                placeholder={`Max ${currency.symbol.trim()}`}
                placeholderTextColor={theme.colors.ink.muted}
                style={[
                  theme.typography.body,
                  theme.typography.amountTabular,
                  styles.amountInput,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.md,
                    borderRadius: theme.radius.compact,
                    borderWidth: theme.touch.hairline,
                    borderColor: theme.colors.border.hairline,
                    backgroundColor: theme.colors.bg.subtle,
                    color: theme.colors.ink.primary,
                  },
                ]}
              />
            </View>

            <View
              style={{
                borderTopWidth: theme.touch.hairline,
                borderBottomWidth: theme.touch.hairline,
                borderColor: theme.colors.border.hairline,
              }}
            >
              {[
                {
                  label: 'Account',
                  value: selectedAccountName ?? 'All accounts',
                  onPress: () => setPickerMode('account'),
                },
                {
                  label: 'Category',
                  value: selectedCategoryName ?? 'All categories',
                  onPress: () => setPickerMode('category'),
                },
                {
                  label: 'Source',
                  value: SOURCE_OPTIONS.find((s) => s.id === (source ?? '__all__'))?.label ?? 'All sources',
                  onPress: () => setPickerMode('source'),
                },
              ].map((row, idx, arr) => (
                <Pressable
                  key={row.label}
                  accessibilityRole="button"
                  android_ripple={{ color: theme.colors.ripple }}
                  onPress={row.onPress}
                  style={[
                    styles.facetRow,
                    {
                      minHeight: theme.touch.minTarget,
                      borderBottomWidth: idx === arr.length - 1 ? 0 : theme.touch.hairline,
                      borderBottomColor: theme.colors.border.hairline,
                    },
                  ]}
                >
                  <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                    {row.label}
                  </Text>
                  <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                    {row.value}
                  </Text>
                </Pressable>
              ))}
            </View>

            {[
              {
                label: 'Exclude reimbursable #tags',
                value: excludeReimbursable,
                onChange: setExcludeReimbursable,
              },
              {
                label: 'Has photo receipt only',
                value: hasAttachmentOnly,
                onChange: setHasAttachmentOnly,
              },
              {
                label: 'Needs review only',
                value: needsReviewOnly,
                onChange: setNeedsReviewOnly,
              },
            ].map((toggle) => (
              <View key={toggle.label} style={[styles.facetRow, { minHeight: theme.touch.minTarget }]}>
                <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                  {toggle.label}
                </Text>
                <Switch
                  value={toggle.value}
                  onValueChange={toggle.onChange}
                  trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
                  thumbColor={theme.colors.bg.surface}
                />
              </View>
            ))}
          </View>
        </ScrollView>
      </BottomSheetModal>

      <PickerSheet
        visible={pickerMode !== null}
        title={
          pickerMode === 'date'
            ? 'Date range'
            : pickerMode === 'account'
              ? 'Account'
              : pickerMode === 'category'
                ? 'Category'
                : pickerMode === 'tag'
                  ? 'Tag'
                  : 'Source'
        }
        options={pickerOptions}
        selectedId={
          pickerMode === 'date'
            ? datePreset
            : pickerMode === 'account'
              ? (accountId ?? '__all__')
              : pickerMode === 'category'
                ? (categoryId ?? '__all__')
                : pickerMode === 'tag'
                  ? (tagId ?? '__all__')
                  : (source ?? '__all__')
        }
        onSelect={(id) => {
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
        }}
        onClose={() => setPickerMode(null)}
      />

      <ImageViewerModal uri={previewUri} onClose={() => setPreviewUri(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  barBtn: { alignItems: 'center', justifyContent: 'center' },
  searchBarWrap: { width: '100%' },
  inputBox: { flexDirection: 'row', alignItems: 'center' },
  input: { flex: 1 },
  chipStrip: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  chip: { justifyContent: 'center' },
  summaryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  listWrap: { flex: 1 },
  amountRow: { flexDirection: 'row', alignItems: 'center' },
  amountInput: { flex: 1 },
  facetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
