import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core';
import type { CategoryRow } from '../../schema';

interface CategoryRowItemProps {
  item: CategoryRow;
  onPress: (item: CategoryRow) => void;
}

export const CategoryRowItem = memo(function CategoryRowItem({
  item,
  onPress,
}: CategoryRowItemProps) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: theme.colors.ripple }}
      onPress={() => onPress(item)}
      style={[
        styles.row,
        {
          minHeight: 56,
          paddingHorizontal: theme.spacing.lg,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
          opacity: item.archived ? 0.6 : 1,
        },
      ]}
    >
      <View style={[styles.left, { gap: theme.spacing.md }]}>
        <View style={[styles.dot, { backgroundColor: item.color }]} />
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
          {item.name}
        </Text>
        {item.archived ? (
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            Archived
          </Text>
        ) : null}
      </View>

      <MaterialIcons name="chevron-right" size={20} color={theme.colors.ink.muted} />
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
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
