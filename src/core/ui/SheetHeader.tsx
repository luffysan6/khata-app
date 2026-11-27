import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme-hook';

interface SheetHeaderProps {
  title: string;
  onClose: () => void;
  closeLabel?: string;
}

/**
 * Shared bottom-sheet title header with hairline bottom border and >=48dp close button.
 */
export function SheetHeader({ title, onClose, closeLabel = 'Done' }: SheetHeaderProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.header,
        {
          paddingLeft: theme.spacing.lg,
          paddingRight: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[theme.typography.title, styles.title, { color: theme.colors.ink.primary }]}
      >
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={closeLabel}
        hitSlop={8}
        android_ripple={{ color: theme.colors.ripple }}
        onPress={onClose}
        style={[
          styles.closeBtn,
          {
            minWidth: theme.touch.minTarget,
            minHeight: theme.touch.minTarget,
            paddingHorizontal: theme.spacing.sm,
          },
        ]}
      >
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
          {closeLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  title: {
    flex: 1,
    paddingRight: 12,
  },
  closeBtn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
});
