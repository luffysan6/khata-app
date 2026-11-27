import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import { addMonths, subMonths } from 'date-fns';
import { useFocusEffect, useRouter } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BottomSheetModal,
  CategoryStrip,
  UndoBanner,
  eventBus,
  formatMoney,
  formatMonthLabel,
  minorToKeypadString,
  nowMs,
  parseMoneyInputToMinor,
  recordDiagnostic,
  useAppTheme,
  useCurrencyConfig,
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

const BudgetListRow = memo(function BudgetListRow({
  item,
  onPress,
}: {
  item: BudgetProgressItem;
  onPress: (item: BudgetProgressItem) => void;
}) {
  const theme = useAppTheme();

  const pct = Math.min(100, Math.round(item.ratio * 100));
  const fillColor =
    item.status === 'over'
      ? theme.colors.money.danger
      : item.status === 'warning'
        ? theme.colors.money.warning
        : theme.colors.accent;

  const statusText =
    item.remainingMinor < 0
      ? `${formatMoney(Math.abs(item.remainingMinor))} over`
      : `${formatMoney(item.remainingMinor)} left`;

  const statusColor =
    item.status === 'over'
      ? theme.colors.money.danger
      : item.status === 'warning'
        ? theme.colors.money.warning
        : theme.colors.ink.muted;

  const rolloverText = item.rollover
    ? item.carryOverMinor === 0
      ? 'Rollover on'
      : `Base ${formatMoney(item.baseLimitMinor)} ${item.carryOverMinor > 0 ? '+' : '-'} ${formatMoney(Math.abs(item.carryOverMinor))} carried`
    : null;

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: theme.colors.ripple }}
      onPress={() => onPress(item)}
      style={[
        styles.row,
        {
          minHeight: 68,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
          gap: theme.spacing.sm,
        },
      ]}
    >
      <View style={styles.rowTop}>
        <View style={[styles.rowLeft, { gap: theme.spacing.sm }]}>
          <View style={[styles.dot, { backgroundColor: item.categoryColor }]} />
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
            {item.categoryName}
          </Text>
          {item.status !== 'ok' ? (
            <Text style={[theme.typography.meta, { color: statusColor }]}>
              {`${Math.round(item.ratio * 100)}%`}
            </Text>
          ) : null}
        </View>

        <Text
          style={[
            theme.typography.bodyMedium,
            theme.typography.amountTabular,
            {
              color:
                item.status === 'over'
                  ? theme.colors.money.danger
                  : theme.colors.ink.primary,
              textAlign: 'right',
            },
          ]}
        >
          {`${formatMoney(item.spentMinor)} / ${formatMoney(item.limitMinor)}`}
        </Text>
      </View>

      <View style={[styles.track, { backgroundColor: theme.colors.bg.subtle }]}>
        <View
          style={[
            styles.fill,
            {
              width: `${pct}%`,
              backgroundColor: fillColor,
            },
          ]}
        />
      </View>

      <View style={styles.rowBottom}>
        <Text style={[theme.typography.meta, { color: statusColor }]}>{statusText}</Text>
        {rolloverText ? (
          <Text
            numberOfLines={1}
            style={[theme.typography.meta, theme.typography.amountTabular, { color: theme.colors.ink.muted }]}
          >
            {rolloverText}
          </Text>
        ) : null}
      </View>
    </Pressable>
  );
});

export function BudgetsScreen() {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();
  const router = useRouter();

  const [monthMs, setMonthMs] = useState<number>(() => nowMs());
  const [overview, setOverview] = useState<MonthlyBudgetsOverview>({
    items: [],
    totalLimitMinor: 0,
    totalSpentMinor: 0,
    totalRemainingMinor: 0,
  });
  const [expenseCategories, setExpenseCategories] = useState<CategoryRow[]>([]);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formCategoryId, setFormCategoryId] = useState<string | null>(null);
  const [formLimit, setFormLimit] = useState('');
  const [formRollover, setFormRollover] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const [nextOverview, cats] = await Promise.all([
      getMonthlyBudgetsOverview(monthMs),
      getActiveCategories('expense'),
    ]);
    setOverview(nextOverview);
    setExpenseCategories(cats);
  }, [monthMs]);

  useFocusEffect(
    useCallback(() => {
      loadData().catch(() => undefined);
    }, [loadData])
  );

  useEffect(() => {
    const unsubs = [
      eventBus.on('budget.updated', () => {
        loadData().catch(() => undefined);
      }),
      eventBus.on('transaction.created', () => {
        loadData().catch(() => undefined);
      }),
      eventBus.on('transaction.updated', () => {
        loadData().catch(() => undefined);
      }),
      eventBus.on('transaction.deleted', () => {
        loadData().catch(() => undefined);
      }),
      eventBus.on('transactions.bulkChanged', () => {
        loadData().catch(() => undefined);
      }),
    ];
    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [loadData]);

  const unbudgetedCategories = useMemo(() => {
    const used = new Set(overview.items.map((i) => i.categoryId));
    return expenseCategories.filter((c) => !used.has(c.id));
  }, [overview.items, expenseCategories]);

  const openCreate = () => {
    const defaultCat = unbudgetedCategories[0]?.id ?? expenseCategories[0]?.id ?? null;
    setEditingId(null);
    setFormCategoryId(defaultCat);
    setFormLimit('');
    setFormRollover(false);
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = useCallback((item: BudgetProgressItem) => {
    setEditingId(item.id);
    setFormCategoryId(item.categoryId);
    setFormLimit(minorToKeypadString(item.baseLimitMinor));
    setFormRollover(item.rollover);
    setFormError(null);
    setSheetOpen(true);
  }, []);

  const handleSave = async () => {
    if (saving) {
      return;
    }
    if (!formCategoryId) {
      setFormError('Select a category');
      return;
    }
    const limitMinor = parseMoneyInputToMinor(formLimit);
    if (!limitMinor || limitMinor <= 0) {
      setFormError('Enter a valid monthly limit');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await upsertBudget({
        categoryId: formCategoryId,
        amountMinor: limitMinor,
        rollover: formRollover,
      });
      setSheetOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not save budget');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingId) {
      return;
    }
    const targetId = editingId;
    try {
      const deleted = await deleteBudget(targetId);
      setSheetOpen(false);
      if (deleted) {
        useUndoStore.getState().showUndo('Budget deleted', async () => {
          await restoreBudget(targetId);
        });
      }
    } catch (err: unknown) {
      setFormError(recordDiagnostic('budgets.delete', err));
    }
  };

  const renderItem = useCallback(
    ({ item }: { item: BudgetProgressItem }) => (
      <BudgetListRow item={item} onPress={openEdit} />
    ),
    [openEdit]
  );

  const remainingColor =
    overview.totalRemainingMinor < 0
      ? theme.colors.money.danger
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

        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={openCreate}
          style={[styles.textBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
            Set
          </Text>
        </Pressable>
      </View>

      <View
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
            Budgeted
          </Text>
          <Text
            style={[
              theme.typography.bodyMedium,
              theme.typography.amountTabular,
              { color: theme.colors.ink.primary, marginTop: theme.spacing.xs },
            ]}
          >
            {formatMoney(overview.totalLimitMinor)}
          </Text>
        </View>

        <View style={styles.summaryCell}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            Spent
          </Text>
          <Text
            style={[
              theme.typography.bodyMedium,
              theme.typography.amountTabular,
              { color: theme.colors.ink.primary, marginTop: theme.spacing.xs },
            ]}
          >
            {formatMoney(overview.totalSpentMinor)}
          </Text>
        </View>

        <View style={[styles.summaryCell, { alignItems: 'flex-end' }]}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            Remaining
          </Text>
          <Text
            style={[
              theme.typography.bodyMedium,
              theme.typography.amountTabular,
              { color: remainingColor, marginTop: theme.spacing.xs, textAlign: 'right' },
            ]}
          >
            {formatMoney(overview.totalRemainingMinor)}
          </Text>
        </View>
      </View>

      <View style={styles.listWrap}>
        <FlashList
          data={overview.items}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 96 }}
          ListEmptyComponent={
            <View style={[styles.empty, { padding: theme.spacing.xxl, gap: theme.spacing.md }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                No monthly budgets set
              </Text>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={openCreate}
                style={[styles.textBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.lg }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Add budget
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

      <BottomSheetModal visible={sheetOpen} onClose={() => setSheetOpen(false)} maxHeightPercent="85%">
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
            <View style={styles.sheetHeader}>
              <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
                {editingId ? 'Edit budget' : 'Monthly budget'}
              </Text>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => setSheetOpen(false)}
                style={[styles.textBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Close
                </Text>
              </Pressable>
            </View>

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                Category
              </Text>
              <CategoryStrip
                categories={expenseCategories}
                selectedId={formCategoryId}
                onSelect={setFormCategoryId}
              />
            </View>

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                {`Monthly limit (${currency.symbol.trim()})`}
              </Text>
              <TextInput
                value={formLimit}
                onChangeText={setFormLimit}
                placeholder="5000"
                placeholderTextColor={theme.colors.ink.muted}
                keyboardType="numeric"
                style={[
                  theme.typography.body,
                  theme.typography.amountTabular,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.md,
                    borderRadius: theme.radius.compact,
                    backgroundColor: theme.colors.bg.subtle,
                    color: theme.colors.ink.primary,
                  },
                ]}
              />
            </View>

            <View style={[styles.switchRow, { minHeight: theme.touch.minTarget }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                Rollover unused limit
              </Text>
              <Switch
                value={formRollover}
                onValueChange={setFormRollover}
                trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
                thumbColor={theme.colors.bg.surface}
              />
            </View>

            {formError ? (
              <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
                {formError}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
              onPress={handleSave}
              disabled={saving}
              style={[
                styles.primaryBtn,
                {
                  minHeight: 52,
                  borderRadius: theme.radius.control,
                  backgroundColor: theme.colors.accent,
                  opacity: saving ? 0.7 : 1,
                },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
                {saving ? 'Saving' : 'Save'}
              </Text>
            </Pressable>

            {editingId ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={handleDelete}
                style={[styles.deleteBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
                  Remove budget
                </Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </BottomSheetModal>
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
  iconBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBtn: {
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
  listWrap: {
    flex: 1,
  },
  row: {
    justifyContent: 'center',
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  track: {
    width: '100%',
    height: 4,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  rowBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  empty: {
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
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
