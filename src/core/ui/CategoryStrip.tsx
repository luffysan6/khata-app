import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme-hook';

export interface CategoryStripItem {
  id: string;
  name: string;
  color: string;
}

interface CategoryStripProps {
  categories: readonly CategoryStripItem[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  allowNone?: boolean;
  noneLabel?: string;
}

export const CategoryStrip = memo(function CategoryStrip({
  categories,
  selectedId,
  onSelect,
  allowNone = false,
  noneLabel = 'Uncategorized',
}: CategoryStripProps) {
  const theme = useAppTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="always"
      contentContainerStyle={[styles.row, { gap: theme.spacing.sm }]}
    >
      {allowNone ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: selectedId === null }}
          hitSlop={{ top: 4, bottom: 4 }}
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => onSelect(null)}
            style={[
              styles.chip,
              {
                minHeight: 40,
                paddingHorizontal: theme.spacing.md,
                borderRadius: theme.radius.compact,
                borderWidth: selectedId === null ? 1.5 : theme.touch.hairline,
                borderColor:
                  selectedId === null ? theme.colors.border.strong : theme.colors.border.hairline,
                backgroundColor:
                  selectedId === null ? theme.colors.bg.surface : theme.colors.bg.subtle,
              },
            ]}
          >
            <Text
              style={[
                selectedId === null ? theme.typography.bodyMedium : theme.typography.body,
                {
                  color:
                    selectedId === null ? theme.colors.ink.primary : theme.colors.ink.secondary,
                },
              ]}
            >
              {noneLabel}
            </Text>
          </Pressable>
        ) : null}

        {categories.map((cat) => {
          const active = cat.id === selectedId;
          return (
            <Pressable
              key={cat.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              hitSlop={{ top: 4, bottom: 4 }}
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => onSelect(active && allowNone ? null : cat.id)}
              style={[
                styles.chip,
                {
                  minHeight: 40,
                  paddingHorizontal: theme.spacing.md,
                  borderRadius: theme.radius.compact,
                  borderWidth: active ? 1.5 : theme.touch.hairline,
                  borderColor: active ? theme.colors.border.strong : theme.colors.border.hairline,
                  backgroundColor: active ? theme.colors.bg.surface : theme.colors.bg.subtle,
                  gap: theme.spacing.sm,
                },
              ]}
            >
              <View style={[styles.dot, { backgroundColor: cat.color }]} />
              <Text
                style={[
                  active ? theme.typography.bodyMedium : theme.typography.body,
                  { color: active ? theme.colors.ink.primary : theme.colors.ink.secondary },
                ]}
              >
                {cat.name}
              </Text>
            </Pressable>
          );
        })}
    </ScrollView>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
