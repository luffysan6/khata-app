import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core';

export const LedgerDayHeader = memo(function LedgerDayHeader({ title }: { title: string }) {
  const theme = useAppTheme();

  return (
    <View
      style={[
        styles.dayHeader,
        {
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.md,
          paddingBottom: theme.spacing.sm,
          backgroundColor: theme.colors.bg.canvas,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        },
      ]}
    >
      <Text style={[theme.typography.metaMedium, { color: theme.colors.ink.muted }]}>{title}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  dayHeader: {
    justifyContent: 'center',
  },
});
