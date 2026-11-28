import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core';
import type { AccountAliasView, CategoryRuleView, IntentWordView } from '../../service';

export type RuleTab = 'categories' | 'intent' | 'aliases';

export type RuleRowUnion =
  | { rowKind: 'categories'; data: CategoryRuleView }
  | { rowKind: 'intent'; data: IntentWordView }
  | { rowKind: 'aliases'; data: AccountAliasView };

interface RuleListRowProps {
  item: RuleRowUnion;
  onRemove: (item: RuleRowUnion) => void;
}

export const RuleListRow = memo(function RuleListRow({ item, onRemove }: RuleListRowProps) {
  const theme = useAppTheme();

  let title = '';
  let subtitle = '';
  let dotColor: string | null = null;
  let iconName: 'delete-outline' | 'visibility-off' = 'delete-outline';

  if (item.rowKind === 'categories') {
    title = item.data.keyword;
    subtitle = `${item.data.categoryName} · ${item.data.hitCount} hit${item.data.hitCount === 1 ? '' : 's'}`;
    dotColor = item.data.categoryColor;
  } else if (item.rowKind === 'aliases') {
    title = `@${item.data.alias}`;
    subtitle = item.data.accountName;
  } else {
    title = item.data.word;
    subtitle = `${item.data.kind === 'income' ? 'Income' : 'Expense'} · ${item.data.isDefault ? 'Built-in' : 'Custom'}`;
    iconName = item.data.isDefault ? 'visibility-off' : 'delete-outline';
  }

  return (
    <View
      style={[
        styles.row,
        {
          minHeight: 56,
          paddingLeft: theme.spacing.lg,
          paddingRight: theme.spacing.sm,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        },
      ]}
    >
      <View style={[styles.left, { gap: theme.spacing.md }]}>
        {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
        <View style={styles.textCol}>
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
            {title}
          </Text>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            {subtitle}
          </Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${title}`}
        android_ripple={{ color: theme.colors.ripple }}
        onPress={() => onRemove(item)}
        style={styles.removeBtn}
      >
        <MaterialIcons name={iconName} size={20} color={theme.colors.ink.muted} />
      </Pressable>
    </View>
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
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  removeBtn: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
