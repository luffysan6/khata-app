import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core';

interface LedgerNeedsReviewStripProps {
  count: number;
  filtered: boolean;
  onToggleFilter: () => void;
  onOpenTriage: () => void;
}

export function LedgerNeedsReviewStrip({
  count,
  filtered,
  onToggleFilter,
  onOpenTriage,
}: LedgerNeedsReviewStripProps) {
  const theme = useAppTheme();
  if (count <= 0) {
    return null;
  }

  return (
    <View
      style={[
        styles.reviewStrip,
        {
          paddingHorizontal: theme.spacing.lg,
          minHeight: theme.touch.minTarget,
          backgroundColor: theme.colors.bg.subtle,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        },
      ]}
    >
      <View style={[styles.reviewLeft, { gap: theme.spacing.sm }]}>
        <View style={[styles.dot, { backgroundColor: theme.colors.money.warning }]} />
        <Text style={[theme.typography.meta, { color: theme.colors.ink.primary }]}>
          {count === 1 ? '1 entry needs review' : `${count} entries need review`}
        </Text>
      </View>
      <View style={[styles.actions, { gap: theme.spacing.xs }]}>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={onToggleFilter}
          style={[styles.reviewAction, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
            {filtered ? 'Show all' : 'Filter'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={onOpenTriage}
          style={[styles.reviewAction, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
            Triage
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  reviewStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  reviewLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reviewAction: {
    justifyContent: 'center',
  },
});
