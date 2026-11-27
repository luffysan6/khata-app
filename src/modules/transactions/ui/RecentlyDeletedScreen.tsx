import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { memo, useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BottomSheetModal,
  ScreenHeader,
  formatDayHeader,
  formatMoney,
  recordDiagnostic,
  useAppTheme,
} from '@/core';
import type { DeletedTransactionItem } from '../schema';
import {
  getRecentlyDeletedTransactions,
  purgeAllRecentlyDeleted,
  purgeTransaction,
  restoreTransaction,
} from '../service';

const DeletedRow = memo(function DeletedRow({
  item,
  onRestore,
  onPurge,
}: {
  item: DeletedTransactionItem;
  onRestore: (id: string) => void;
  onPurge: (item: DeletedTransactionItem) => void;
}) {
  const theme = useAppTheme();

  const title =
    item.type === 'transfer'
      ? `${item.accountName} to ${item.toAccountName ?? 'Account'}`
      : (item.categoryName ?? 'Uncategorized');

  const dotColor =
    item.type === 'transfer'
      ? theme.colors.ink.muted
      : (item.categoryColor ?? theme.colors.ink.muted);

  const amountColor =
    item.type === 'income'
      ? theme.colors.money.income
      : item.type === 'transfer'
        ? theme.colors.ink.secondary
        : theme.colors.money.expense;

  const meta = `Deleted ${formatDayHeader(item.deletedAt)} · ${item.accountName}`;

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
        <View style={[styles.dot, { backgroundColor: dotColor }]} />
        <View style={styles.rowMiddle}>
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}
          >
            {title}
          </Text>
          {item.note ? (
            <Text
              numberOfLines={1}
              ellipsizeMode="tail"
              style={[theme.typography.body, { color: theme.colors.ink.secondary }]}
            >
              {item.note}
            </Text>
          ) : null}
          <Text
            numberOfLines={1}
            style={[theme.typography.meta, { color: theme.colors.ink.muted, marginTop: theme.spacing.xs }]}
          >
            {meta}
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

      <View style={[styles.rowActions, { gap: theme.spacing.md }]}>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => onPurge(item)}
          style={[styles.actionBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.metaMedium, { color: theme.colors.money.danger }]}>
            Delete forever
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => onRestore(item.id)}
          style={[styles.actionBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
            Restore
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

export function RecentlyDeletedScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const [items, setItems] = useState<DeletedTransactionItem[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<DeletedTransactionItem | 'all' | null>(null);
  const [busy, setBusy] = useState(false);

  const loadDeleted = useCallback(async () => {
    try {
      setErrorMessage(null);
      const rows = await getRecentlyDeletedTransactions();
      setItems(rows);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('trash.load', err));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDeleted();
    }, [loadDeleted])
  );

  const handleRestore = useCallback(
    async (id: string) => {
      try {
        setErrorMessage(null);
        await restoreTransaction(id);
        await loadDeleted();
      } catch (err: unknown) {
        setErrorMessage(recordDiagnostic('trash.restore', err));
      }
    },
    [loadDeleted]
  );

  const handleConfirmPurge = async () => {
    if (!confirmTarget || busy) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    try {
      if (confirmTarget === 'all') {
        await purgeAllRecentlyDeleted();
      } else {
        await purgeTransaction(confirmTarget.id);
      }
      setConfirmTarget(null);
      await loadDeleted();
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('trash.purge', err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <ScreenHeader
        title="Recently deleted"
        onBack={() => router.back()}
        rightSlot={
          items.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => setConfirmTarget('all')}
              style={[
                styles.actionBtn,
                { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
                Empty
              </Text>
            </Pressable>
          ) : undefined
        }
      />

      {errorMessage ? (
        <Text
          style={[
            theme.typography.meta,
            {
              color: theme.colors.money.danger,
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.sm,
            },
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
            <DeletedRow
              item={item}
              onRestore={handleRestore}
              onPurge={(entry) => setConfirmTarget(entry)}
            />
          )}
          contentContainerStyle={{ paddingBottom: 32 }}
          ListEmptyComponent={
            <View style={[styles.empty, { padding: theme.spacing.xxl, gap: theme.spacing.sm }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                No deleted entries
              </Text>
              <Text
                style={[
                  theme.typography.meta,
                  { color: theme.colors.ink.muted, textAlign: 'center' },
                ]}
              >
                Deleted entries stay recoverable here for 30 days before permanent removal.
              </Text>
            </View>
          }
        />
      </View>

      <BottomSheetModal visible={confirmTarget !== null} onClose={() => setConfirmTarget(null)}>
        <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
          <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
            {confirmTarget === 'all' ? 'Empty recently deleted?' : 'Delete forever?'}
          </Text>
          <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
            {confirmTarget === 'all'
              ? 'All deleted entries and their attached receipts will be removed permanently.'
              : 'This entry and any attached receipt photo will be removed permanently.'}
          </Text>
          <View style={[styles.confirmActions, { gap: theme.spacing.md }]}>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => setConfirmTarget(null)}
              style={[styles.actionBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.md }]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={handleConfirmPurge}
              disabled={busy}
              style={[styles.actionBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.md }]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
                {busy ? 'Deleting' : 'Delete forever'}
              </Text>
            </Pressable>
          </View>
        </View>
      </BottomSheetModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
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
    gap: 12,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowMiddle: {
    flex: 1,
  },
  rowActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
});
