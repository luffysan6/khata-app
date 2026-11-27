import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ReactNode } from 'react';

import { useAppTheme } from '../theme-hook';

interface ScreenHeaderProps {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  rightSlot?: ReactNode;
}

/**
 * Shared top navigation bar adhering to no-slop-ui hairline surface rules.
 */
export function ScreenHeader({
  title,
  onBack,
  backLabel = 'Back',
  rightSlot,
}: ScreenHeaderProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.header,
        {
          paddingHorizontal: onBack ? theme.spacing.md : theme.spacing.lg,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        },
      ]}
    >
      {onBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel}
          android_ripple={{ color: theme.colors.ripple }}
          onPress={onBack}
          style={[
            styles.barBtn,
            { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget },
          ]}
        >
          <MaterialIcons name="arrow-back" size={22} color={theme.colors.ink.primary} />
        </Pressable>
      ) : null}

      <Text
        numberOfLines={1}
        style={[
          theme.typography.title,
          styles.title,
          { color: theme.colors.ink.primary },
        ]}
      >
        {title}
      </Text>

      {rightSlot ?? (onBack ? <View style={{ width: theme.touch.minTarget }} /> : null)}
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
  barBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flexShrink: 1,
  },
});
