import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMoney, useAppTheme, useCurrencyConfig } from '@/core';
import type { BudgetProgressItem } from '../../progress';

interface BudgetListRowProps {
  item: BudgetProgressItem;
  onPress: (item: BudgetProgressItem) => void;
}

export const BudgetListRow = memo(function BudgetListRow({
  item,
  onPress,
}: BudgetListRowProps) {
  const theme = useAppTheme();
  useCurrencyConfig();

  const barColor =
    item.status === 'over'
      ? theme.colors.money.danger
      : item.status === 'warning'
        ? theme.colors.money.warning
        : theme.colors.accent;

  const pct = Math.min(100, Math.max(0, Math.round(item.ratio * 100)));
  const remainingLabel =
    item.remainingMinor >= 0
      ? `${formatMoney(item.remainingMinor)} left`
      : `${formatMoney(Math.abs(item.remainingMinor))} over`;

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: theme.colors.ripple }}
      onPress={() => onPress(item)}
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
      <View style={styles.topLine}>
        <View style={[styles.catLeft, { gap: theme.spacing.sm }]}>
          <View style={[styles.dot, { backgroundColor: item.categoryColor }]} />
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
            {item.categoryName}
          </Text>
          {item.rollover ? (
            <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
              {item.carryOverMinor === 0
                ? '· Rollover'
                : item.carryOverMinor > 0
                  ? `· +${formatMoney(item.carryOverMinor)}`
                  : `· -${formatMoney(Math.abs(item.carryOverMinor))}`}
            </Text>
          ) : null}
        </View>

        <Text
          style={[
            theme.typography.metaMedium,
            theme.typography.amountTabular,
            {
              color:
                item.remainingMinor < 0
                  ? theme.colors.money.danger
                  : theme.colors.ink.secondary,
            },
          ]}
        >
          {remainingLabel}
        </Text>
      </View>

      <View
        style={[
          styles.track,
          {
            backgroundColor: theme.colors.bg.subtle,
            borderRadius: theme.radius.compact,
          },
        ]}
      >
        <View
          style={[
            styles.fill,
            {
              width: `${pct}%`,
              backgroundColor: barColor,
              borderRadius: theme.radius.compact,
            },
          ]}
        />
      </View>

      <Text
        style={[
          theme.typography.meta,
          theme.typography.amountTabular,
          { color: theme.colors.ink.muted },
        ]}
      >
        {`${formatMoney(item.spentMinor)} of ${formatMoney(item.limitMinor)}`}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    minHeight: 72,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  catLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  track: {
    height: 4,
    overflow: 'hidden',
  },
  fill: {
    height: 4,
  },
});
