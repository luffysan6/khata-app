import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmSheet, ScreenHeader, recordDiagnostic, useAppTheme } from '@/core';
import type { DeletedTransactionItem } from '../schema';
import {
  getRecentlyDeletedTransactions,
  purgeAllRecentlyDeleted,
  purgeTransaction,
  restoreTransaction,
} from '../service';
import { DeletedTransactionRow } from './components/DeletedTransactionRow';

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
            <DeletedTransactionRow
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

      <ConfirmSheet
        visible={confirmTarget !== null}
        title={confirmTarget === 'all' ? 'Empty recently deleted?' : 'Delete forever?'}
        message={
          confirmTarget === 'all'
            ? 'All deleted entries and their attached receipts will be removed permanently.'
            : 'This entry and any attached receipt photo will be removed permanently.'
        }
        confirmLabel={busy ? 'Deleting' : 'Delete forever'}
        busy={busy}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={handleConfirmPurge}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  listWrap: { flex: 1 },
  actionBtn: { alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', justifyContent: 'center' },
});
