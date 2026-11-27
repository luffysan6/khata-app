import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDayHeader, formatMoney, useAppTheme, useCurrencyConfig } from '@/core';
import type { ImportCandidateItem } from '../../schema';

interface ImportPreviewRowProps {
  item: ImportCandidateItem;
  onToggleSelect: (key: string) => void;
  onPickCategory: (item: ImportCandidateItem) => void;
}

/**
 * Flat hairline preview row allowing individual duplicate override and category reassignment.
 */
export const ImportPreviewRow = memo(function ImportPreviewRow({
  item,
  onToggleSelect,
  onPickCategory,
}: ImportPreviewRowProps) {
  const theme = useAppTheme();
  useCurrencyConfig();

  const amountColor =
    item.type === 'income' ? theme.colors.money.income : theme.colors.money.expense;

  const statusText = item.isDuplicate
    ? 'Likely duplicate'
    : item.needsReview
      ? 'Needs category'
      : 'New';

  const statusColor =
    item.isDuplicate || item.needsReview ? theme.colors.money.warning : theme.colors.ink.muted;

  return (
    <View
      style={[
        styles.row,
        {
          minHeight: 64,
          paddingRight: theme.spacing.lg,
          paddingLeft: theme.spacing.xs,
          paddingVertical: theme.spacing.sm,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
          opacity: item.selected ? 1 : 0.6,
          gap: theme.spacing.xs,
        },
      ]}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.selected }}
        android_ripple={{ color: theme.colors.ripple }}
        onPress={() => onToggleSelect(item.key)}
        style={[styles.checkBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
      >
        <MaterialIcons
          name={item.selected ? 'check-box' : 'check-box-outline-blank'}
          size={22}
          color={item.selected ? theme.colors.accentInk : theme.colors.ink.muted}
        />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        android_ripple={{ color: theme.colors.ripple }}
        onPress={() => onPickCategory(item)}
        style={styles.middle}
      >
        <View style={[styles.catLine, { gap: theme.spacing.sm }]}>
          <View
            style={[
              styles.dot,
              { backgroundColor: item.categoryColor ?? theme.colors.ink.muted },
            ]}
          />
          <Text
            numberOfLines={1}
            style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary, flexShrink: 1 }]}
          >
            {item.categoryName ?? 'Uncategorized'}
          </Text>
          <MaterialIcons name="keyboard-arrow-down" size={16} color={theme.colors.ink.muted} />
        </View>

        <Text
          numberOfLines={1}
          ellipsizeMode="tail"
          style={[theme.typography.body, { color: theme.colors.ink.secondary }]}
        >
          {item.note}
        </Text>

        <Text numberOfLines={1} style={[theme.typography.meta, { color: statusColor }]}>
          {`${formatDayHeader(item.occurredAt)} · ${statusText}`}
        </Text>
      </Pressable>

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
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  middle: {
    flex: 1,
    gap: 4,
  },
  catLine: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
