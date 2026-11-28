import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet } from 'react-native';

import { useAppTheme } from '../theme-hook';

interface FloatingAddButtonProps {
  onPress: () => void;
  accessibilityLabel?: string;
}

export function FloatingAddButton({
  onPress,
  accessibilityLabel = 'Add entry',
}: FloatingAddButtonProps) {
  const theme = useAppTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      android_ripple={{ color: theme.colors.rippleOnAccent }}
      onPress={onPress}
      style={[
        styles.fab,
        {
          right: theme.spacing.lg,
          bottom: theme.spacing.lg,
          borderRadius: theme.radius.control,
          backgroundColor: theme.colors.accent,
          borderWidth: theme.touch.hairline,
          borderColor: theme.colors.border.strong,
        },
      ]}
    >
      <MaterialIcons name="add" size={26} color={theme.colors.onAccent} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
