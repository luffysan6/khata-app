import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '../theme-hook';

interface ScreenHeaderProps {
  title?: string;
  titleSlot?: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  rightSlot?: ReactNode;
}

/**
 * Shared top navigation bar adhering to minimal hairline surface rules.
 */
export function ScreenHeader({
  title,
  titleSlot,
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
          paddingLeft: onBack ? theme.spacing.xs : theme.spacing.lg,
          paddingRight: rightSlot ? theme.spacing.sm : theme.spacing.lg,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
          gap: theme.spacing.xs,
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

      <View style={styles.titleArea}>
        {titleSlot ?? (
          <Text
            numberOfLines={1}
            style={[theme.typography.title, { color: theme.colors.ink.primary }]}
          >
            {title ?? ''}
          </Text>
        )}
      </View>

      {rightSlot ? <View style={styles.rightArea}>{rightSlot}</View> : null}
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
  titleArea: {
    flex: 1,
    justifyContent: 'center',
  },
  rightArea: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
