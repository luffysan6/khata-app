import { format } from 'date-fns';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMoney, useAppTheme, useCurrencyConfig } from '@/core';
import type { RecurringRuleListItem } from '../../schema';

interface RecurringRuleRowProps {
  item: RecurringRuleListItem;
  onPress: (item: RecurringRuleListItem) => void;
}

const INTERVAL_LABEL: Record<RecurringRuleListItem['interval'], string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

export const RecurringRuleRow = memo(function RecurringRuleRow({
  item,
  onPress,
}: RecurringRuleRowProps) {
  const theme = useAppTheme();
  useCurrencyConfig();

  const title =
    item.note.trim() ||
    (item.type === 'transfer'
      ? `${item.accountName} -> ${item.toAccountName ?? '?'}`
      : item.categoryName ?? 'Uncategorized');

  const amountColor =
    item.type === 'income' ? theme.colors.money.income : theme.colors.money.expense;
  const amountPrefix = item.type === 'income' ? '+' : item.type === 'expense' ? '-' : '';
  const dueStr = format(new Date(item.nextDue), 'd MMM yyyy');
  const modeStr = item.mode === 'auto_post' ? 'Auto-post' : 'Remind';

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: theme.colors.ripple }}
      onPress={() => onPress(item)}
      style={[
        styles.row,
        {
          minHeight: 60,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
          opacity: item.active ? 1 : 0.6,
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
      <View style={styles.middle}>
        <Text
          numberOfLines={1}
          style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}
        >
          {title}
        </Text>
        <Text numberOfLines={1} style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
          {`${INTERVAL_LABEL[item.interval]} · Next ${dueStr} · ${modeStr}${item.active ? '' : ' · Paused'}`}
        </Text>
      </View>

      <Text
        style={[
          theme.typography.bodyMedium,
          theme.typography.amountTabular,
          { color: amountColor },
        ]}
      >
        {`${amountPrefix}${formatMoney(item.amountMinor)}`}
      </Text>
    </Pressable>
  );
});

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
  middle: {
    flex: 1,
    gap: 2,
  },
});
