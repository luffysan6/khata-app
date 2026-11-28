import { StyleSheet, Text, View } from 'react-native';

import { formatMoney, useAppTheme, useCurrencyConfig } from '@/core';
import type { InsightsReport } from '../../calculations';

interface InsightsBreakdownSectionsProps {
  report: InsightsReport;
}

export function InsightsBreakdownSections({ report }: InsightsBreakdownSectionsProps) {
  const theme = useAppTheme();
  useCurrencyConfig();

  return (
    <>
      <View style={{ marginTop: theme.spacing.lg }}>
        <Text
          style={[
            theme.typography.sectionTitle,
            {
              color: theme.colors.ink.muted,
              paddingHorizontal: theme.spacing.lg,
              paddingBottom: theme.spacing.sm,
            },
          ]}
        >
          Budget daily pace
        </Text>
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderBottomWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
          }}
        >
          {report.budgetPace.length === 0 ? (
            <View style={{ padding: theme.spacing.lg }}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.muted }]}>
                No active daily budget pace for this month.
              </Text>
            </View>
          ) : (
            report.budgetPace.map((item, idx) => (
              <View
                key={item.categoryId}
                style={[
                  styles.row,
                  {
                    minHeight: 52,
                    paddingHorizontal: theme.spacing.lg,
                    paddingVertical: theme.spacing.sm,
                    borderBottomWidth:
                      idx === report.budgetPace.length - 1 ? 0 : theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                    gap: theme.spacing.md,
                  },
                ]}
              >
                <View style={[styles.dot, { backgroundColor: item.categoryColor }]} />
                <View style={styles.flexCol}>
                  <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                    {item.categoryName}
                  </Text>
                  <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                    {`${item.daysLeft}d left · ${
                      item.overBudget
                        ? `${formatMoney(Math.abs(item.remainingMinor))} over`
                        : `${formatMoney(item.remainingMinor)} remaining`
                    }`}
                  </Text>
                </View>
                <Text
                  style={[
                    theme.typography.bodyMedium,
                    theme.typography.amountTabular,
                    {
                      color: item.overBudget
                        ? theme.colors.money.danger
                        : theme.colors.ink.primary,
                    },
                  ]}
                >
                  {item.safeDailyMinor !== null
                    ? `${formatMoney(item.safeDailyMinor)}/day`
                    : item.overBudget
                      ? 'Over'
                      : 'Exhausted'}
                </Text>
              </View>
            ))
          )}
        </View>
      </View>

      <View style={{ marginTop: theme.spacing.lg }}>
        <Text
          style={[
            theme.typography.sectionTitle,
            {
              color: theme.colors.ink.muted,
              paddingHorizontal: theme.spacing.lg,
              paddingBottom: theme.spacing.sm,
            },
          ]}
        >
          Recurring vs discretionary
        </Text>
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderBottomWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
            padding: theme.spacing.lg,
            gap: theme.spacing.sm,
          }}
        >
          <View style={styles.splitLine}>
            <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
              {`Recurring (${report.recurringSplit.recurringPct}%)`}
            </Text>
            <Text
              style={[
                theme.typography.bodyMedium,
                theme.typography.amountTabular,
                { color: theme.colors.ink.primary },
              ]}
            >
              {formatMoney(report.recurringSplit.recurringMinor)}
            </Text>
          </View>
          <View style={styles.splitLine}>
            <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
              Discretionary
            </Text>
            <Text
              style={[
                theme.typography.bodyMedium,
                theme.typography.amountTabular,
                { color: theme.colors.ink.primary },
              ]}
            >
              {formatMoney(report.recurringSplit.discretionaryMinor)}
            </Text>
          </View>
        </View>
      </View>

      <View style={{ marginTop: theme.spacing.lg }}>
        <Text
          style={[
            theme.typography.sectionTitle,
            {
              color: theme.colors.ink.muted,
              paddingHorizontal: theme.spacing.lg,
              paddingBottom: theme.spacing.sm,
            },
          ]}
        >
          Top notes this month
        </Text>
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderBottomWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
          }}
        >
          {report.topNotes.length === 0 ? (
            <View style={{ padding: theme.spacing.lg }}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.muted }]}>
                No merchant notes recorded this month.
              </Text>
            </View>
          ) : (
            report.topNotes.map((item, idx) => (
              <View
                key={item.note}
                style={[
                  styles.row,
                  {
                    minHeight: 48,
                    paddingHorizontal: theme.spacing.lg,
                    paddingVertical: theme.spacing.sm,
                    borderBottomWidth: idx === report.topNotes.length - 1 ? 0 : theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                  },
                ]}
              >
                <View style={styles.flexCol}>
                  <Text
                    numberOfLines={1}
                    style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}
                  >
                    {item.note}
                  </Text>
                  <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                    {`${item.count} transaction${item.count === 1 ? '' : 's'}`}
                  </Text>
                </View>
                <Text
                  style={[
                    theme.typography.bodyMedium,
                    theme.typography.amountTabular,
                    { color: theme.colors.ink.primary },
                  ]}
                >
                  {formatMoney(item.totalMinor)}
                </Text>
              </View>
            ))
          )}
        </View>
      </View>

      <View style={{ marginTop: theme.spacing.lg }}>
        <Text
          style={[
            theme.typography.sectionTitle,
            {
              color: theme.colors.ink.muted,
              paddingHorizontal: theme.spacing.lg,
              paddingBottom: theme.spacing.sm,
            },
          ]}
        >
          6-month cashflow
        </Text>
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderBottomWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
          }}
        >
          {report.cashflow.map((point, idx) => (
            <View
              key={point.monthMs}
              style={[
                styles.row,
                {
                  minHeight: 48,
                  paddingHorizontal: theme.spacing.lg,
                  paddingVertical: theme.spacing.sm,
                  borderBottomWidth: idx === report.cashflow.length - 1 ? 0 : theme.touch.hairline,
                  borderBottomColor: theme.colors.border.hairline,
                },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary, flex: 1 }]}>
                {point.label}
              </Text>
              <Text
                style={[
                  theme.typography.meta,
                  theme.typography.amountTabular,
                  { color: theme.colors.ink.muted, marginRight: theme.spacing.md },
                ]}
              >
                {`+${formatMoney(point.incomeMinor)} / -${formatMoney(point.expenseMinor)}`}
              </Text>
              <Text
                style={[
                  theme.typography.bodyMedium,
                  theme.typography.amountTabular,
                  {
                    color:
                      point.netMinor < 0 ? theme.colors.money.danger : theme.colors.money.income,
                  },
                ]}
              >
                {formatMoney(point.netMinor, { showSign: true })}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  flexCol: {
    flex: 1,
    gap: 2,
  },
  splitLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
