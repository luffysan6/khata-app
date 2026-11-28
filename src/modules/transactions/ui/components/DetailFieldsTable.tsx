import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDayHeader, formatTime, keypadStringToMinor, useAppTheme } from '@/core';
import type { TransactionType } from '../../schema';

interface DetailFieldsTableProps {
  type: TransactionType;
  accountName: string;
  toAccountName: string;
  occurredAt: number;
  hasAttachment: boolean;
  splitsCount: number;
  amountRaw: string;
  selectedTagNames: readonly string[];
  onPickAccount: (target: 'from' | 'to') => void;
  onOpenDate: () => void;
  onOpenAttachment: () => void;
  onOpenSplit: () => void;
  onOpenTags: () => void;
  onError: (msg: string) => void;
}

export function DetailFieldsTable({
  type,
  accountName,
  toAccountName,
  occurredAt,
  hasAttachment,
  splitsCount,
  amountRaw,
  selectedTagNames,
  onPickAccount,
  onOpenDate,
  onOpenAttachment,
  onOpenSplit,
  onOpenTags,
  onError,
}: DetailFieldsTableProps) {
  const theme = useAppTheme();

  const rows: Array<{
    key: string;
    label: string;
    value: string;
    accent?: boolean;
    onPress: () => void;
  }> = [
    {
      key: 'from',
      label: type === 'transfer' ? 'From account' : 'Account',
      value: accountName,
      onPress: () => {
        Keyboard.dismiss();
        onPickAccount('from');
      },
    },
    ...(type === 'transfer'
      ? [
          {
            key: 'to',
            label: 'To account',
            value: toAccountName,
            onPress: () => {
              Keyboard.dismiss();
              onPickAccount('to');
            },
          },
        ]
      : []),
    {
      key: 'date',
      label: 'Date',
      value: `${formatDayHeader(occurredAt)} · ${formatTime(occurredAt)}`,
      onPress: () => {
        Keyboard.dismiss();
        onOpenDate();
      },
    },
    {
      key: 'photo',
      label: 'Photo',
      value: hasAttachment ? 'Change or remove' : 'Add photo',
      accent: true,
      onPress: () => {
        Keyboard.dismiss();
        onOpenAttachment();
      },
    },
    ...(type !== 'transfer'
      ? [
          {
            key: 'split',
            label: 'Split by category',
            value: splitsCount >= 2 ? `Split (${splitsCount})` : 'Add split',
            accent: true,
            onPress: () => {
              Keyboard.dismiss();
              if (keypadStringToMinor(amountRaw) <= 0) {
                onError('Enter an amount before splitting');
                return;
              }
              onOpenSplit();
            },
          },
        ]
      : []),
    {
      key: 'tags',
      label: 'Tags',
      value: selectedTagNames.length > 0 ? selectedTagNames.join(' ') : 'Add tags',
      accent: true,
      onPress: () => {
        Keyboard.dismiss();
        onOpenTags();
      },
    },
  ];

  return (
    <View
      style={{
        borderTopWidth: theme.touch.hairline,
        borderBottomWidth: theme.touch.hairline,
        borderColor: theme.colors.border.hairline,
        backgroundColor: theme.colors.bg.surface,
      }}
    >
      {rows.map((row, idx) => (
        <Pressable
          key={row.key}
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={row.onPress}
          style={[
            styles.fieldRow,
            {
              minHeight: theme.touch.minTarget,
              paddingHorizontal: theme.spacing.md,
              borderBottomWidth: idx === rows.length - 1 ? 0 : theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
            },
          ]}
        >
          <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
            {row.label}
          </Text>
          <Text
            numberOfLines={1}
            style={[
              theme.typography.bodyMedium,
              {
                color: row.accent ? theme.colors.accentInk : theme.colors.ink.primary,
                maxWidth: '65%',
                textAlign: 'right',
              },
            ]}
          >
            {row.value}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
