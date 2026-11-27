import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Haptics from 'expo-haptics';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BottomSheetModal,
  formatDayHeader,
  formatMoney,
  formatTime,
  recordDiagnostic,
  useAppTheme,
} from '@/core';
import { getLastExportedAt } from '@/modules/settings';
import type { BackupPayload, ImportDryRunSummary } from '../schema';
import {
  cleanupUnusedReceiptFiles,
  commitBackupRestore,
  exportCsvTransactions,
  exportJsonBackup,
  pickAndDryRunBackupImport,
} from '../service';

export function ExportImportScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const [lastExportedAt, setLastExportedAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [dryRunPayload, setDryRunPayload] = useState<BackupPayload | null>(null);
  const [dryRunSummary, setDryRunSummary] = useState<ImportDryRunSummary | null>(null);

  const loadMeta = useCallback(async () => {
    try {
      const ts = await getLastExportedAt();
      setLastExportedAt(ts);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('export.loadMeta', err));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadMeta();
    }, [loadMeta])
  );

  const handleExportJson = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const ts = await exportJsonBackup();
      setLastExportedAt(ts);
      setStatusMessage('JSON backup shared');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await exportCsvTransactions();
      setStatusMessage('CSV exported');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'CSV export failed');
    } finally {
      setBusy(false);
    }
  };

  const handlePickImport = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await pickAndDryRunBackupImport();
      if (!res) {
        return;
      }
      if (!res.ok) {
        setErrorMessage(res.error);
        return;
      }
      setDryRunPayload(res.payload);
      setDryRunSummary(res.summary);
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not read backup file');
    } finally {
      setBusy(false);
    }
  };

  const handleCleanupAttachments = async () => {
    if (busy) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const removed = await cleanupUnusedReceiptFiles();
      setStatusMessage(
        removed === 0
          ? 'No unused receipt files'
          : `Removed ${removed} unused receipt ${removed === 1 ? 'file' : 'files'}`
      );
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('export.cleanupAttachments', err));
    } finally {
      setBusy(false);
    }
  };

  const handleCommitRestore = async () => {
    if (!dryRunPayload || busy) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    try {
      await commitBackupRestore(dryRunPayload);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined
      );
      setDryRunPayload(null);
      setDryRunSummary(null);
      setStatusMessage('Backup restored');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Restore failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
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
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => router.back()}
          style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
        >
          <MaterialIcons name="arrow-back" size={22} color={theme.colors.ink.primary} />
        </Pressable>
        <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
          Export & backup
        </Text>
        <View style={{ width: theme.touch.minTarget }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.lg }}>
        <View
          style={{
            padding: theme.spacing.md,
            backgroundColor: theme.colors.bg.subtle,
            borderRadius: theme.radius.compact,
            gap: theme.spacing.xs,
          }}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
            {lastExportedAt
              ? `Last backup: ${formatDayHeader(lastExportedAt)} · ${formatTime(lastExportedAt)}`
              : 'No backup exported yet'}
          </Text>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
            No cloud sync is enabled. Export a monthly JSON backup so losing this phone does not lose your ledger.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
          onPress={handleExportJson}
          disabled={busy}
          style={[
            styles.primaryBtn,
            {
              minHeight: 52,
              borderRadius: theme.radius.control,
              backgroundColor: theme.colors.accent,
              opacity: busy ? 0.7 : 1,
            },
          ]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
            Export JSON backup
          </Text>
        </Pressable>

        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderBottomWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
          }}
        >
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={handleExportCsv}
            disabled={busy}
            style={[
              styles.actionRow,
              {
                minHeight: 60,
                paddingHorizontal: theme.spacing.md,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Export CSV spreadsheet
              </Text>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted, marginTop: theme.spacing.xs }]}>
                All active transactions for Excel or Sheets
              </Text>
            </View>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Share
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={handlePickImport}
            disabled={busy}
            style={[
              styles.actionRow,
              {
                minHeight: 60,
                paddingHorizontal: theme.spacing.md,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Restore from JSON backup
              </Text>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted, marginTop: theme.spacing.xs }]}>
                Validates schema, references, and previews counts before writing
              </Text>
            </View>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Choose
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={handleCleanupAttachments}
            disabled={busy}
            style={[
              styles.actionRow,
              {
                minHeight: 60,
                paddingHorizontal: theme.spacing.md,
              },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Clean unused receipt files
              </Text>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted, marginTop: theme.spacing.xs }]}>
                Remove orphaned attachments not linked to active or trashed entries
              </Text>
            </View>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Clean
            </Text>
          </Pressable>
        </View>

        {statusMessage ? (
          <Text style={[theme.typography.meta, { color: theme.colors.money.income }]}>
            {statusMessage}
          </Text>
        ) : null}
        {errorMessage ? (
          <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
            {errorMessage}
          </Text>
        ) : null}
      </ScrollView>

      <BottomSheetModal
        visible={dryRunSummary !== null}
        onClose={() => {
          setDryRunPayload(null);
          setDryRunSummary(null);
        }}
        maxHeightPercent="80%"
      >
        {dryRunSummary ? (
          <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
            <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
              Dry-run summary
            </Text>
            <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
              {`Exported ${formatDayHeader(dryRunSummary.exportedAt)} · ${formatTime(dryRunSummary.exportedAt)}. Restoring replaces current local data with this backup.`}
            </Text>

            <View
              style={{
                borderTopWidth: theme.touch.hairline,
                borderBottomWidth: theme.touch.hairline,
                borderColor: theme.colors.border.hairline,
              }}
            >
              {[
                { label: 'Accounts', value: String(dryRunSummary.counts.accounts) },
                { label: 'Categories', value: String(dryRunSummary.counts.categories) },
                { label: 'Transactions', value: String(dryRunSummary.counts.transactions) },
                { label: 'Budgets', value: String(dryRunSummary.counts.budgets) },
                { label: 'Recurring rules', value: String(dryRunSummary.counts.recurringRules) },
                { label: 'Keyword rules', value: String(dryRunSummary.counts.keywordRules) },
                { label: 'Total income', value: formatMoney(dryRunSummary.totalIncomeMinor) },
                { label: 'Total expense', value: formatMoney(dryRunSummary.totalExpenseMinor) },
              ].map((item, idx, arr) => (
                <View
                  key={item.label}
                  style={[
                    styles.summaryRow,
                    {
                      minHeight: 40,
                      borderBottomWidth:
                        idx === arr.length - 1 ? 0 : theme.touch.hairline,
                      borderBottomColor: theme.colors.border.hairline,
                    },
                  ]}
                >
                  <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                    {item.label}
                  </Text>
                  <Text
                    style={[
                      theme.typography.bodyMedium,
                      theme.typography.amountTabular,
                      { color: theme.colors.ink.primary, textAlign: 'right' },
                    ]}
                  >
                    {item.value}
                  </Text>
                </View>
              ))}
            </View>

            <View style={[styles.confirmActions, { gap: theme.spacing.md }]}>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => {
                  setDryRunPayload(null);
                  setDryRunSummary(null);
                }}
                style={[styles.confirmBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={handleCommitRestore}
                disabled={busy}
                style={[styles.confirmBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
                  {busy ? 'Restoring' : 'Restore'}
                </Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </BottomSheetModal>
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
  barBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowText: {
    flex: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  confirmBtn: {
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
