import { FlashList } from '@shopify/flash-list';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CategoryStrip,
  ScreenHeader,
  UndoBanner,
  formatDayHeader,
  formatMoney,
  formatTime,
  recordDiagnostic,
  useAppTheme,
  useUndoStore,
} from '@/core';
import { getCategoriesMostUsedFirst, type CategoryRow } from '@/modules/categories';
import type { LedgerTransactionItem } from '../schema';
import {
  getNeedsReviewQueue,
  resolveNeedsReviewEntry,
  updateTransaction,
} from '../service';

const TriageRow = memo(function TriageRow({
  item,
  categories,
  onAssign,
  onEdit,
}: {
  item: LedgerTransactionItem;
  categories: readonly CategoryRow[];
  onAssign: (item: LedgerTransactionItem, categoryId: string | null) => void;
  onEdit: (id: string) => void;
}) {
  const theme = useAppTheme();
  const amountColor =
    item.type === 'income' ? theme.colors.money.income : theme.colors.money.expense;

  return (
    <View
      style={[
        styles.row,
        {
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
        <View style={styles.rowText}>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}
          >
            {item.note || item.categoryName || 'Uncategorized'}
          </Text>
          <Text
            numberOfLines={1}
            style={[theme.typography.meta, { color: theme.colors.ink.muted, marginTop: theme.spacing.xs }]}
          >
            {`${formatDayHeader(item.occurredAt)} · ${formatTime(item.occurredAt)} · ${item.accountName}`}
          </Text>
        </View>

        <Text
          style={[
            theme.typography.bodyMedium,
            theme.typography.amountTabular,
            { color: amountColor, textAlign: 'right' },
          ]}
        >
          {formatMoney(item.amountMinor, { showSign: item.type === 'income' })}
        </Text>
      </View>

      {item.type !== 'transfer' ? (
        <CategoryStrip
          categories={categories}
          selectedId={item.categoryId}
          onSelect={(catId) => onAssign(item, catId)}
          allowNone={false}
        />
      ) : null}

      <View style={[styles.rowActions, { gap: theme.spacing.md }]}>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => onAssign(item, item.categoryId)}
          style={[styles.actionBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.metaMedium, { color: theme.colors.ink.secondary }]}>
            Mark reviewed
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => onEdit(item.id)}
          style={[styles.actionBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
            Edit
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

export function NeedsReviewTriageScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const [items, setItems] = useState<LedgerTransactionItem[]>([]);
  const [expenseCats, setExpenseCats] = useState<CategoryRow[]>([]);
  const [incomeCats, setIncomeCats] = useState<CategoryRow[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadQueue = useCallback(async () => {
    try {
      setErrorMessage(null);
      const [queue, expCats, incCats] = await Promise.all([
        getNeedsReviewQueue(),
        getCategoriesMostUsedFirst('expense'),
        getCategoriesMostUsedFirst('income'),
      ]);
      setItems(queue);
      setExpenseCats(expCats);
      setIncomeCats(incCats);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('triage.load', err));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadQueue();
    }, [loadQueue])
  );

  const handleAssign = useCallback(
    async (item: LedgerTransactionItem, categoryId: string | null) => {
      try {
        setErrorMessage(null);
        await resolveNeedsReviewEntry(item.id, categoryId);
        await Haptics.selectionAsync().catch(() => undefined);
        setItems((prev) => prev.filter((row) => row.id !== item.id));
        useUndoStore.getState().showUndo('Entry reviewed', async () => {
          await updateTransaction(item.id, {
            type: item.type,
            amountMinor: item.amountMinor,
            accountId: item.accountId,
            toAccountId: item.toAccountId,
            categoryId: item.categoryId,
            note: item.note,
            occurredAt: item.occurredAt,
            attachmentUri: item.attachmentUri,
            needsReview: true,
          });
          await loadQueue();
        });
      } catch (err: unknown) {
        setErrorMessage(recordDiagnostic('triage.assign', err));
      }
    },
    [loadQueue]
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <ScreenHeader title="Review entries" onBack={() => router.back()} />

      <View
        style={[
          styles.metaStrip,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
          {items.length === 0
            ? 'All entries reviewed'
            : `${items.length} remaining · Tap a category to assign and teach rules`}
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
          data={items}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TriageRow
              item={item}
              categories={item.type === 'income' ? incomeCats : expenseCats}
              onAssign={handleAssign}
              onEdit={(id) => router.push(`/transaction/${id}`)}
            />
          )}
          contentContainerStyle={{ paddingBottom: 80 }}
          ListEmptyComponent={
            <View style={[styles.empty, { padding: theme.spacing.xxl, gap: theme.spacing.sm }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                Nothing left to review
              </Text>
            </View>
          }
        />
      </View>

      <UndoBanner bottomOffset={16} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  metaStrip: { width: '100%' },
  listWrap: { flex: 1 },
  row: { justifyContent: 'center' },
  rowTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  rowText: { flex: 1 },
  rowActions: { flexDirection: 'row', justifyContent: 'flex-end' },
  actionBtn: { alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', justifyContent: 'center' },
});
