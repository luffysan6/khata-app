import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  formatMoney,
  formatTime,
  resolveAttachmentUri,
  useAppTheme,
  useCurrencyConfig,
} from '@/core';
import type { LedgerTransactionItem } from '../../schema';

interface TransactionListRowProps {
  item: LedgerTransactionItem;
  tagNames?: readonly string[];
  splitSummary?: string;
  showDate?: boolean;
  dateLabel?: string;
  onPress: (id: string) => void;
  onPreviewImage: (uri: string) => void;
}

/**
 * Reusable flat hairline transaction row shared across Ledger, Search, and Triage views.
 */
export const TransactionListRow = memo(function TransactionListRow({
  item,
  tagNames,
  splitSummary,
  showDate = false,
  dateLabel,
  onPress,
  onPreviewImage,
}: TransactionListRowProps) {
  const theme = useAppTheme();
  useCurrencyConfig();

  const title =
    item.type === 'transfer'
      ? `${item.accountName} to ${item.toAccountName ?? 'Account'}`
      : (splitSummary ?? item.categoryName ?? 'Uncategorized');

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

  const amountText = formatMoney(item.amountMinor, {
    showSign: item.type === 'income',
  });

  const metaParts = [showDate && dateLabel ? dateLabel : formatTime(item.occurredAt)];
  if (item.type !== 'transfer') {
    metaParts.push(item.accountName);
  }
  if (tagNames && tagNames.length > 0) {
    metaParts.push(tagNames.map((t) => `#${t}`).join(' '));
  }
  if (item.needsReview) {
    metaParts.push('Needs review');
  }

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: theme.colors.ripple }}
      onPress={() => onPress(item.id)}
      style={[
        styles.txRow,
        {
          minHeight: 60,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
          gap: theme.spacing.md,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: dotColor }]} />

      <View style={styles.txMiddle}>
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
          ellipsizeMode="tail"
          style={[
            theme.typography.meta,
            {
              color: item.needsReview
                ? theme.colors.money.warning
                : theme.colors.ink.muted,
              marginTop: theme.spacing.xs,
            },
          ]}
        >
          {metaParts.join(' · ')}
        </Text>
      </View>

      {item.attachmentUri ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View attached photo"
          hitSlop={4}
          onPress={() => onPreviewImage(item.attachmentUri!)}
          style={[
            styles.thumbWrap,
            {
              borderRadius: theme.radius.compact,
              borderColor: theme.colors.border.hairline,
              borderWidth: theme.touch.hairline,
            },
          ]}
        >
          <Image
            source={{ uri: resolveAttachmentUri(item.attachmentUri) ?? item.attachmentUri }}
            style={styles.thumbImg}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={item.id}
            transition={0}
          />
        </Pressable>
      ) : null}

      <Text
        style={[
          theme.typography.bodyMedium,
          theme.typography.amountTabular,
          { color: amountColor, textAlign: 'right' },
        ]}
      >
        {amountText}
      </Text>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  txRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  txMiddle: {
    flex: 1,
  },
  thumbWrap: {
    width: 40,
    height: 40,
    overflow: 'hidden',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
});
