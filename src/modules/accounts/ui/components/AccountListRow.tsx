import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMoney, useAppTheme, useCurrencyConfig } from '@/core';
import type { AccountWithBalance } from '../../schema';

interface AccountListRowProps {
  item: AccountWithBalance;
  onPress: (item: AccountWithBalance) => void;
}

const TYPE_LABEL: Record<AccountWithBalance['type'], string> = {
  cash: 'Cash',
  bank: 'Bank',
  upi: 'UPI',
  card: 'Card',
};

export const AccountListRow = memo(function AccountListRow({
  item,
  onPress,
}: AccountListRowProps) {
  const theme = useAppTheme();
  useCurrencyConfig();

  const balanceColor =
    item.balanceMinor < 0 ? theme.colors.money.danger : theme.colors.ink.primary;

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
        },
      ]}
    >
      <View style={styles.left}>
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
          {item.name}
        </Text>
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
          {`${TYPE_LABEL[item.type]}${item.archived ? ' · Archived' : ''}`}
        </Text>
      </View>

      <Text
        style={[
          theme.typography.bodyMedium,
          theme.typography.amountTabular,
          { color: balanceColor },
        ]}
      >
        {formatMoney(item.balanceMinor)}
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
  left: {
    flex: 1,
    gap: 2,
  },
});
