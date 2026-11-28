import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core';

interface LedgerFilterBarProps {
  selectedAccountName: string | null;
  selectedCategoryName: string | null;
  selectedTagName: string | null;
  hasActiveFilter: boolean;
  onOpenPicker: (mode: 'account' | 'category' | 'tag') => void;
  onClear: () => void;
}

export function LedgerFilterBar({
  selectedAccountName,
  selectedCategoryName,
  selectedTagName,
  hasActiveFilter,
  onOpenPicker,
  onClear,
}: LedgerFilterBarProps) {
  const theme = useAppTheme();

  const chips: Array<{
    key: 'account' | 'category' | 'tag';
    label: string;
    active: boolean;
  }> = [
    {
      key: 'account',
      label: selectedAccountName ?? 'All accounts',
      active: Boolean(selectedAccountName),
    },
    {
      key: 'category',
      label: selectedCategoryName ?? 'All categories',
      active: Boolean(selectedCategoryName),
    },
    {
      key: 'tag',
      label: selectedTagName ? `#${selectedTagName}` : 'All tags',
      active: Boolean(selectedTagName),
    },
  ];

  return (
    <View
      style={[
        styles.filterRow,
        {
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
          gap: theme.spacing.sm,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
          backgroundColor: theme.colors.bg.canvas,
        },
      ]}
    >
      {chips.map((chip) => (
        <Pressable
          key={chip.key}
          accessibilityRole="button"
          hitSlop={{ top: 4, bottom: 4 }}
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => onOpenPicker(chip.key)}
          style={[
            styles.filterChip,
            {
              minHeight: 40,
              paddingHorizontal: theme.spacing.md,
              borderRadius: theme.radius.compact,
              borderWidth: chip.active ? 1.5 : theme.touch.hairline,
              borderColor: chip.active
                ? theme.colors.border.strong
                : theme.colors.border.hairline,
              backgroundColor: chip.active ? theme.colors.bg.surface : theme.colors.bg.subtle,
            },
          ]}
        >
          <Text
            style={[
              chip.active ? theme.typography.metaMedium : theme.typography.meta,
              { color: chip.active ? theme.colors.ink.primary : theme.colors.ink.secondary },
            ]}
          >
            {chip.label}
          </Text>
        </Pressable>
      ))}

      {hasActiveFilter ? (
        <Pressable
          accessibilityRole="button"
          hitSlop={{ top: 4, bottom: 4 }}
          android_ripple={{ color: theme.colors.ripple }}
          onPress={onClear}
          style={[styles.clearChip, { minHeight: 40, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.metaMedium, { color: theme.colors.accentInk }]}>
            Clear
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  filterChip: {
    justifyContent: 'center',
  },
  clearChip: {
    justifyContent: 'center',
  },
});
