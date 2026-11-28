import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMonthLabel } from '../dates';
import { useAppTheme } from '../theme-hook';

interface MonthHeaderTitleProps {
  monthMs: number;
  onPrev: () => void;
  onNext: () => void;
}

export function MonthHeaderTitle({ monthMs, onPrev, onNext }: MonthHeaderTitleProps) {
  const theme = useAppTheme();

  return (
    <View style={[styles.monthBar, { gap: theme.spacing.xs, marginLeft: -theme.spacing.sm }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous month"
        android_ripple={{ color: theme.colors.ripple }}
        onPress={onPrev}
        style={styles.iconBtn}
      >
        <MaterialIcons name="chevron-left" size={24} color={theme.colors.ink.secondary} />
      </Pressable>

      <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
        {formatMonthLabel(monthMs)}
      </Text>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next month"
        android_ripple={{ color: theme.colors.ripple }}
        onPress={onNext}
        style={styles.iconBtn}
      >
        <MaterialIcons name="chevron-right" size={24} color={theme.colors.ink.secondary} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
