import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  BottomSheetModal,
  SheetHeader,
  formatDayHeader,
  formatMoney,
  formatTime,
  useAppTheme,
} from '@/core';
import type { ImportDryRunSummary } from '../../schema';

interface BackupDryRunSheetProps {
  summary: ImportDryRunSummary | null;
  busy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function BackupDryRunSheet({
  summary,
  busy,
  onClose,
  onConfirm,
}: BackupDryRunSheetProps) {
  const theme = useAppTheme();

  const rows = summary
    ? [
        { label: 'Accounts', value: String(summary.counts.accounts) },
        { label: 'Categories', value: String(summary.counts.categories) },
        { label: 'Transactions', value: String(summary.counts.transactions) },
        { label: 'Budgets', value: String(summary.counts.budgets) },
        { label: 'Recurring rules', value: String(summary.counts.recurringRules) },
        { label: 'Keyword rules', value: String(summary.counts.keywordRules) },
        ...(summary.bundledAttachmentCount !== undefined
          ? [{ label: 'Receipts bundled', value: String(summary.bundledAttachmentCount) }]
          : []),
        { label: 'Total income', value: formatMoney(summary.totalIncomeMinor) },
        { label: 'Total expense', value: formatMoney(summary.totalExpenseMinor) },
      ]
    : [];

  return (
    <BottomSheetModal visible={summary !== null} onClose={onClose} maxHeightPercent="80%">
      <SheetHeader title="Dry-run summary" onClose={onClose} closeLabel="Close" />
      {summary ? (
        <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
            {`Exported ${formatDayHeader(summary.exportedAt)} · ${formatTime(summary.exportedAt)}. Restoring replaces current local data with this backup.`}
          </Text>

          <View
            style={{
              borderTopWidth: theme.touch.hairline,
              borderBottomWidth: theme.touch.hairline,
              borderColor: theme.colors.border.hairline,
            }}
          >
            {rows.map((item, idx, arr) => (
              <View
                key={item.label}
                style={[
                  styles.summaryRow,
                  {
                    minHeight: 40,
                    borderBottomWidth: idx === arr.length - 1 ? 0 : theme.touch.hairline,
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
              onPress={onClose}
              style={[styles.confirmBtn, { minHeight: theme.touch.minTarget }]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={onConfirm}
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
  );
}

const styles = StyleSheet.create({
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
