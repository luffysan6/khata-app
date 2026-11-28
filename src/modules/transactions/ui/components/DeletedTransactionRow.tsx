import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDayHeader, formatMoney, useAppTheme } from '@/core';
import type { DeletedTransactionItem } from '../../schema';

export const DeletedTransactionRow = memo(function DeletedTransactionRow({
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

const styles = StyleSheet.create({
  row: { justifyContent: 'center' },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  rowMiddle: { flex: 1 },
  rowActions: { flexDirection: 'row', justifyContent: 'flex-end' },
  actionBtn: { alignItems: 'center', justifyContent: 'center' },
});
