import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDayHeader, formatTime, useAppTheme } from '@/core';

interface CaptureTopBarProps {
  occurredAt: number;
  onOpenDate: () => void;
  onOpenLedger: () => void;
}

export function CaptureTopBar({ occurredAt, onOpenDate, onOpenLedger }: CaptureTopBarProps) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.topBar,
        { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.xs },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Change date"
        android_ripple={{ color: theme.colors.ripple }}
        onPress={() => {
          Keyboard.dismiss();
          onOpenDate();
        }}
        style={[
          styles.topAction,
          {
            minHeight: theme.touch.minTarget,
            paddingHorizontal: theme.spacing.sm,
            borderRadius: theme.radius.compact,
          },
        ]}
      >
        <MaterialIcons name="calendar-today" size={16} color={theme.colors.ink.secondary} />
        <Text
          style={[
            theme.typography.meta,
            { color: theme.colors.ink.secondary, marginLeft: theme.spacing.xs },
          ]}
        >
          {`${formatDayHeader(occurredAt)} · ${formatTime(occurredAt)}`}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open ledger"
        android_ripple={{ color: theme.colors.ripple }}
        onPress={onOpenLedger}
        style={[
          styles.topAction,
          {
            minHeight: theme.touch.minTarget,
            paddingHorizontal: theme.spacing.sm,
            borderRadius: theme.radius.compact,
          },
        ]}
      >
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
          Ledger
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
