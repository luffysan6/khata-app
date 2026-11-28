import { StyleSheet, Text, View } from 'react-native';

import { formatMoney, useAppTheme, useCurrencyConfig } from '@/core';
import type { CategoryTrendItem } from '../../calculations';

interface CategoryComparisonSectionProps {
  previousMonthLabel: string;
  trends: readonly CategoryTrendItem[];
}

export function CategoryComparisonSection({
  previousMonthLabel,
  trends,
}: CategoryComparisonSectionProps) {
  const theme = useAppTheme();
  useCurrencyConfig();

  return (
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
        {`Category spend vs ${previousMonthLabel}`}
      </Text>

      <View
        style={{
          backgroundColor: theme.colors.bg.surface,
          borderTopWidth: theme.touch.hairline,
          borderBottomWidth: theme.touch.hairline,
          borderColor: theme.colors.border.hairline,
        }}
      >
        {trends.length === 0 ? (
          <View style={{ padding: theme.spacing.lg }}>
            <Text style={[theme.typography.body, { color: theme.colors.ink.muted }]}>
              No expenses recorded in this or the previous month.
            </Text>
          </View>
        ) : (
          trends.map((item, idx) => {
            const pctText =
              item.deltaPct === null
                ? 'New'
                : `${item.deltaPct > 0 ? '+' : ''}${item.deltaPct}%`;
            const pctColor =
              item.deltaMinor > 0
                ? theme.colors.money.danger
                : item.deltaMinor < 0
                  ? theme.colors.money.income
                  : theme.colors.ink.muted;

            return (
              <View
                key={item.categoryId ?? 'uncategorized'}
                style={[
                  styles.row,
                  {
                    minHeight: 56,
                    paddingHorizontal: theme.spacing.lg,
                    paddingVertical: theme.spacing.sm,
                    borderBottomWidth: idx === trends.length - 1 ? 0 : theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                    gap: theme.spacing.md,
                  },
                ]}
              >
                <View
                  style={[
                    styles.dot,
                    { backgroundColor: item.categoryColor ?? theme.colors.ink.muted },
                  ]}
                />
                <View style={styles.left}>
                  <Text
                    numberOfLines={1}
                    style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}
                  >
                    {item.categoryName}
                  </Text>
                  <Text
                    style={[
                      theme.typography.meta,
                      theme.typography.amountTabular,
                      { color: theme.colors.ink.muted },
                    ]}
                  >
                    {`Prev: ${formatMoney(item.previousMinor)}`}
                  </Text>
                </View>
                <View style={styles.right}>
                  <Text
                    style={[
                      theme.typography.bodyMedium,
                      theme.typography.amountTabular,
                      { color: theme.colors.ink.primary },
                    ]}
                  >
                    {formatMoney(item.currentMinor)}
                  </Text>
                  <Text
                    style={[
                      theme.typography.meta,
                      theme.typography.amountTabular,
                      { color: pctColor },
                    ]}
                  >
                    {pctText}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  left: {
    flex: 1,
    gap: 2,
  },
  right: {
    alignItems: 'flex-end',
    gap: 2,
  },
});
