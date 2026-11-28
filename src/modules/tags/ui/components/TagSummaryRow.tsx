import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMoney, useAppTheme, useCurrencyConfig } from '@/core';
import type { TagSummaryItem } from '../../schema';

interface TagSummaryRowProps {
  item: TagSummaryItem;
  onPress: (item: TagSummaryItem) => void;
}

export const TagSummaryRow = memo(function TagSummaryRow({ item, onPress }: TagSummaryRowProps) {
  const theme = useAppTheme();
  useCurrencyConfig();

  const metaParts = [
    `${item.transactionCount} txn${item.transactionCount === 1 ? '' : 's'}`,
    ...(item.reimbursable ? ['Reimbursable'] : []),
    ...(item.archived ? ['Archived'] : []),
  ];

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
          opacity: item.archived ? 0.6 : 1,
          gap: theme.spacing.md,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: item.color }]} />
      <View style={styles.left}>
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
          {`#${item.name}`}
        </Text>
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
          {metaParts.join(' · ')}
        </Text>
      </View>
      <Text
        style={[
          theme.typography.bodyMedium,
          theme.typography.amountTabular,
          { color: theme.colors.ink.primary },
        ]}
      >
        {formatMoney(item.totalExpenseMinor)}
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
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  left: {
    flex: 1,
    gap: 2,
  },
});
