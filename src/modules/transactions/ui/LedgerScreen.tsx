import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import { addMonths, subMonths } from 'date-fns';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BottomSheetModal,
  ImageViewerModal,
  PickerSheet,
  UndoBanner,
  eventBus,
  formatMoney,
  formatMonthLabel,
  nowMs,
  recordDiagnostic,
  useAppTheme,
  useCurrencyConfig,
  type PickerOption,
} from '@/core';
import { getActiveAccounts, type AccountRow } from '@/modules/accounts';
import { getActiveCategories, type CategoryRow } from '@/modules/categories';
import { shouldShowMonthlyBackupReminder } from '@/modules/export';
import {
  getStayOpenAfterSave,
  setBackupReminderSnoozedAt,
  setStayOpenAfterSave,
} from '@/modules/settings';
import { getSplitSummariesForTransactions } from '@/modules/splits';
import { getActiveTags, getTagsMapForTransactions, type TagRow } from '@/modules/tags';
import type { LedgerFilter } from '../schema';
import {
  buildLedgerListItems,
  getLedgerMonthData,
  type LedgerListRow,
  type LedgerMonthData,
} from '../service';
import { TransactionListRow } from './components/TransactionListRow';

const LedgerDayHeader = memo(function LedgerDayHeader({ title }: { title: string }) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.dayHeader,
        {
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
          backgroundColor: theme.colors.bg.canvas,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        },
      ]}
    >
      <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>{title}</Text>
    </View>
  );
});

export function LedgerScreen() {
  const theme = useAppTheme();
  useCurrencyConfig();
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
  const [stayOpenAfterSave, setStayOpenState] = useState(false);
  const [showBackupReminder, setShowBackupReminder] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [pickerMode, setPickerMode] = useState<'account' | 'category' | 'tag' | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [previewUri, setPreviewUri] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      setLoadError(null);
      const [data, accs, cats, activeTags, stayOpen, needsBackup] = await Promise.all([
        getLedgerMonthData(monthMs, filter),
        getActiveAccounts(),
        getActiveCategories(),
        getActiveTags(),
        getStayOpenAfterSave(),
        shouldShowMonthlyBackupReminder(),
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
      setStayOpenState(stayOpen);
      setShowBackupReminder(data.items.length > 0 && needsBackup);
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
      eventBus.on('transaction.created', () => {
        loadAll();
      }),
      eventBus.on('transaction.updated', () => {
        loadAll();
      }),
      eventBus.on('transaction.deleted', () => {
        loadAll();
      }),
      eventBus.on('transactions.bulkChanged', () => {
        loadAll();
      }),
      eventBus.on('account.updated', () => {
        loadAll();
      }),
      eventBus.on('tag.updated', () => {
        loadAll();
      }),
    ];
    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [loadAll]);

  const listRows = useMemo(
    () => buildLedgerListItems(monthData.items),
    [monthData.items]
  );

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
        ...accounts.map((a) => ({
          id: a.id,
          label: a.name,
          meta: a.type.toUpperCase(),
        })),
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

  const handleToggleStayOpen = async (next: boolean) => {
    setStayOpenState(next);
    await setStayOpenAfterSave(next);
  };

  const handleRowPress = useCallback(
    (id: string) => {
      router.push(`/transaction/${id}`);
    },
    [router]
  );

  const handlePreviewImage = useCallback((uri: string) => {
    setPreviewUri(uri);
  }, []);

  const renderItem = useCallback(
    ({ item }: { item: LedgerListRow }) => {
      if (item.kind === 'header') {
        return <LedgerDayHeader title={item.title} />;
      }
      return (
        <TransactionListRow
          item={item.item}
          tagNames={tagNamesByTx.get(item.item.id)}
          splitSummary={splitSummariesByTx.get(item.item.id)}
          onPress={handleRowPress}
          onPreviewImage={handlePreviewImage}
        />
      );
    },
    [handleRowPress, handlePreviewImage, tagNamesByTx, splitSummariesByTx]
  );

  const netColor =
    monthData.summary.netMinor < 0
      ? theme.colors.money.danger
      : monthData.summary.netMinor > 0
        ? theme.colors.money.income
        : theme.colors.ink.primary;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: theme.spacing.md,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <View style={styles.monthBar}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => setMonthMs((prev) => subMonths(prev, 1).getTime())}
            style={styles.iconBtn}
          >
            <MaterialIcons name="chevron-left" size={24} color={theme.colors.ink.secondary} />
          </Pressable>

          <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
            {formatMonthLabel(monthMs)}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => setMonthMs((prev) => addMonths(prev, 1).getTime())}
            style={styles.iconBtn}
          >
            <MaterialIcons name="chevron-right" size={24} color={theme.colors.ink.secondary} />
          </Pressable>
        </View>

        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search ledger"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => router.push('/search')}
            style={styles.iconBtn}
          >
            <MaterialIcons name="search" size={22} color={theme.colors.ink.secondary} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Capture options"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => setOptionsOpen(true)}
            style={styles.iconBtn}
          >
            <MaterialIcons name="tune" size={22} color={theme.colors.ink.secondary} />
          </Pressable>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open spending insights"
        android_ripple={{ color: theme.colors.ripple }}
        onPress={() => router.push('/insights')}
        style={[
          styles.summaryStrip,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <View style={styles.summaryCell}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            Income
          </Text>
          <Text
            style={[
              theme.typography.bodyMedium,
              theme.typography.amountTabular,
              { color: theme.colors.money.income, marginTop: theme.spacing.xs },
            ]}
          >
            {formatMoney(monthData.summary.incomeMinor)}
          </Text>
        </View>

        <View style={styles.summaryCell}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            Expense
          </Text>
          <Text
            style={[
              theme.typography.bodyMedium,
              theme.typography.amountTabular,
              { color: theme.colors.money.expense, marginTop: theme.spacing.xs },
            ]}
          >
            {formatMoney(monthData.summary.expenseMinor)}
          </Text>
        </View>

        <View style={[styles.summaryCell, { alignItems: 'flex-end' }]}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Net</Text>
          <Text
            style={[
              theme.typography.bodyMedium,
              theme.typography.amountTabular,
              { color: netColor, marginTop: theme.spacing.xs, textAlign: 'right' },
            ]}
          >
            {formatMoney(monthData.summary.netMinor, { showSign: monthData.summary.netMinor > 0 })}
          </Text>
        </View>
      </Pressable>

      <View
        style={[
          styles.filterRow,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            gap: theme.spacing.sm,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
            backgroundColor: theme.colors.bg.canvas,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          hitSlop={{ top: 4, bottom: 4 }}
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => setPickerMode('account')}
          style={[
            styles.filterChip,
            {
              minHeight: 40,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.compact,
              borderWidth: theme.touch.hairline,
              borderColor: filter.accountId
                ? theme.colors.accent
                : theme.colors.border.hairline,
              backgroundColor: theme.colors.bg.surface,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.meta,
              { color: filter.accountId ? theme.colors.accentInk : theme.colors.ink.secondary },
            ]}
          >
            {selectedAccountName ?? 'All accounts'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          hitSlop={{ top: 4, bottom: 4 }}
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => setPickerMode('category')}
          style={[
            styles.filterChip,
            {
              minHeight: 40,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.compact,
              borderWidth: theme.touch.hairline,
              borderColor: filter.categoryId
                ? theme.colors.accent
                : theme.colors.border.hairline,
              backgroundColor: theme.colors.bg.surface,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.meta,
              { color: filter.categoryId ? theme.colors.accentInk : theme.colors.ink.secondary },
            ]}
          >
            {selectedCategoryName ?? 'All categories'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          hitSlop={{ top: 4, bottom: 4 }}
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => setPickerMode('tag')}
          style={[
            styles.filterChip,
            {
              minHeight: 40,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.compact,
              borderWidth: theme.touch.hairline,
              borderColor: filter.tagId
                ? theme.colors.accent
                : theme.colors.border.hairline,
              backgroundColor: theme.colors.bg.surface,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.meta,
              { color: filter.tagId ? theme.colors.accentInk : theme.colors.ink.secondary },
            ]}
          >
            {selectedTagName ? `#${selectedTagName}` : 'All tags'}
          </Text>
        </Pressable>

        {hasActiveFilter ? (
          <Pressable
            accessibilityRole="button"
            hitSlop={{ top: 4, bottom: 4 }}
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => setFilter({})}
            style={[styles.clearChip, { minHeight: 40, paddingHorizontal: theme.spacing.sm }]}
          >
            <Text style={[theme.typography.meta, { color: theme.colors.accentInk }]}>Clear</Text>
          </Pressable>
        ) : null}
      </View>

      {showBackupReminder ? (
        <View
          style={[
            styles.reviewStrip,
            {
              paddingHorizontal: theme.spacing.lg,
              minHeight: theme.touch.minTarget,
              backgroundColor: theme.colors.bg.surface,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
            },
          ]}
        >
          <Text
            numberOfLines={1}
            style={[theme.typography.meta, { color: theme.colors.ink.secondary, flex: 1 }]}
          >
            Back up ledger locally (monthly reminder)
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => {
                setShowBackupReminder(false);
                setBackupReminderSnoozedAt(nowMs()).catch(() => undefined);
              }}
              style={[styles.reviewAction, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
            >
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                Later
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => router.push('/export')}
              style={[styles.reviewAction, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                Export
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {monthData.needsReviewCount > 0 ? (
        <View
          style={[
            styles.reviewStrip,
            {
              paddingHorizontal: theme.spacing.lg,
              minHeight: theme.touch.minTarget,
              backgroundColor: theme.colors.bg.subtle,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
            },
          ]}
        >
          <View style={[styles.reviewLeft, { gap: theme.spacing.sm }]}>
            <View style={[styles.dot, { backgroundColor: theme.colors.money.warning }]} />
            <Text style={[theme.typography.meta, { color: theme.colors.ink.primary }]}>
              {monthData.needsReviewCount === 1
                ? '1 entry needs review'
                : `${monthData.needsReviewCount} entries need review`}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs }}>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() =>
                setFilter((prev) => ({
                  ...prev,
                  needsReviewOnly: !prev.needsReviewOnly,
                }))
              }
              style={[styles.reviewAction, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
            >
              <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
                {filter.needsReviewOnly ? 'Show all' : 'Filter'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => router.push('/triage')}
              style={[styles.reviewAction, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                Triage
              </Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {loadError ? (
        <Text
          style={[
            theme.typography.meta,
            {
              color: theme.colors.money.danger,
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.xs,
            },
          ]}
        >
          {loadError}
        </Text>
      ) : null}

      <View style={styles.listContainer}>
        <FlashList
          data={listRows}
          keyExtractor={(item) => item.key}
          getItemType={(item) => item.kind}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 96 }}
          ListEmptyComponent={
            <View style={[styles.emptyState, { padding: theme.spacing.xxl, gap: theme.spacing.md }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                {hasActiveFilter
                  ? 'No matching entries'
                  : `No entries for ${formatMonthLabel(monthMs)}`}
              </Text>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() =>
                  hasActiveFilter
                    ? setFilter({})
                    : router.push('/capture?from=ledger')
                }
                style={[
                  styles.emptyAction,
                  { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.lg },
                ]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  {hasActiveFilter ? 'Clear filters' : 'Record entry'}
                </Text>
              </Pressable>
            </View>
          }
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add entry"
        android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
        onPress={() => router.push('/capture?from=ledger')}
        style={[
          styles.fab,
          {
            right: theme.spacing.lg,
            bottom: theme.spacing.lg,
            borderRadius: theme.radius.control,
            backgroundColor: theme.colors.accent,
          },
        ]}
      >
        <MaterialIcons name="add" size={26} color={theme.colors.onAccent} />
      </Pressable>

      <PickerSheet
        visible={pickerMode !== null}
        title={
          pickerMode === 'account'
            ? 'Filter by account'
            : pickerMode === 'category'
              ? 'Filter by category'
              : 'Filter by tag'
        }
        options={pickerOptions}
        selectedId={
          pickerMode === 'account'
            ? (filter.accountId ?? '__all__')
            : pickerMode === 'category'
              ? (filter.categoryId ?? '__all__')
              : (filter.tagId ?? '__all__')
        }
        onSelect={(id) => {
          const resolved = id === '__all__' ? null : id;
          if (pickerMode === 'account') {
            setFilter((prev) => ({ ...prev, accountId: resolved }));
          } else if (pickerMode === 'category') {
            setFilter((prev) => ({ ...prev, categoryId: resolved }));
          } else if (pickerMode === 'tag') {
            setFilter((prev) => ({ ...prev, tagId: resolved }));
          }
        }}
        onClose={() => setPickerMode(null)}
      />

      <BottomSheetModal visible={optionsOpen} onClose={() => setOptionsOpen(false)}>
        <View style={{ paddingBottom: theme.spacing.xl }}>
          <View
            style={[
              styles.sheetHeader,
              {
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              },
            ]}
          >
            <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
              Capture options
            </Text>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => setOptionsOpen(false)}
              style={[
                styles.closeAction,
                { minHeight: theme.touch.minTarget, minWidth: theme.touch.minTarget },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                Close
              </Text>
            </Pressable>
          </View>

          <View
            style={[
              styles.optionRow,
              {
                minHeight: theme.touch.minTarget,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
              },
            ]}
          >
            <View style={styles.optionText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Stay open after save
              </Text>
              <Text
                style={[
                  theme.typography.meta,
                  { color: theme.colors.ink.muted, marginTop: theme.spacing.xs },
                ]}
              >
                Keep Capture open for back-to-back entries instead of returning to the previous app.
              </Text>
            </View>
            <Switch
              value={stayOpenAfterSave}
              onValueChange={handleToggleStayOpen}
              trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
              thumbColor={theme.colors.bg.surface}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => {
              eventBus
                .emit('notification.refreshRequested', { reason: 'manual' })
                .catch(() => undefined);
              setOptionsOpen(false);
            }}
            style={[
              styles.optionRow,
              {
                minHeight: theme.touch.minTarget,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                borderTopWidth: theme.touch.hairline,
                borderTopColor: theme.colors.border.hairline,
              },
            ]}
          >
            <View style={styles.optionText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Re-post quick notification
              </Text>
              <Text
                style={[
                  theme.typography.meta,
                  { color: theme.colors.ink.muted, marginTop: theme.spacing.xs },
                ]}
              >
                Restore the ongoing shade notification if it was dismissed.
              </Text>
            </View>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Post
            </Text>
          </Pressable>
        </View>
      </BottomSheetModal>
      <ImageViewerModal uri={previewUri} onClose={() => setPreviewUri(null)} />
      <UndoBanner bottomOffset={88} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryCell: {
    flex: 1,
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  filterChip: {
    justifyContent: 'center',
  },
  clearChip: {
    justifyContent: 'center',
  },
  reviewStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewAction: {
    justifyContent: 'center',
  },
  listContainer: {
    flex: 1,
  },
  dayHeader: {
    justifyContent: 'center',
  },
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  txMiddle: {
    flex: 1,
  },
  thumbWrap: {
    width: 40,
    height: 40,
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyAction: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    position: 'absolute',
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
  },
  scrim: {
    flex: 1,
  },
  optionsSheet: {
    width: '100%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeAction: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  optionText: {
    flex: 1,
  },
});
