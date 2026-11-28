import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMoney, useAppTheme } from '@/core';
import type { MonthSummary } from '../../schema';

interface LedgerSummaryStripProps {
  summary: MonthSummary;
  onOpenInsights: () => void;
}

export function LedgerSummaryStrip({ summary, onOpenInsights }: LedgerSummaryStripProps) {
  const theme = useAppTheme();

  const netColor =
    summary.netMinor < 0
      ? theme.colors.money.danger
      : summary.netMinor > 0
        ? theme.colors.money.income
        : theme.colors.ink.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Open spending insights"
      android_ripple={{ color: theme.colors.ripple }}
      onPress={onOpenInsights}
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
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Income</Text>
        <Text
          style={[
            theme.typography.bodyMedium,
            theme.typography.amountTabular,
            { color: theme.colors.money.income, marginTop: theme.spacing.xs },
          ]}
        >
          {formatMoney(summary.incomeMinor)}
        </Text>
      </View>

      <View style={styles.summaryCell}>
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Expense</Text>
        <Text
          style={[
            theme.typography.bodyMedium,
            theme.typography.amountTabular,
            { color: theme.colors.money.expense, marginTop: theme.spacing.xs },
          ]}
        >
          {formatMoney(summary.expenseMinor)}
        </Text>
      </View>

      <View style={[styles.summaryCell, { alignItems: 'flex-end' }]}>
        <View style={[styles.netHeader, { gap: theme.spacing.xs }]}>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Net</Text>
          <MaterialIcons name="chevron-right" size={14} color={theme.colors.ink.muted} />
        </View>
        <Text
          style={[
            theme.typography.bodyMedium,
            theme.typography.amountTabular,
            { color: netColor, marginTop: theme.spacing.xs, textAlign: 'right' },
          ]}
        >
          {formatMoney(summary.netMinor, { showSign: summary.netMinor > 0 })}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  summaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryCell: {
    flex: 1,
  },
  netHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
