import { format } from 'date-fns';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatMoney, useAppTheme, useCurrencyConfig } from '@/core';
import type { RecurringRuleListItem } from '../../schema';

interface DueRemindersSectionProps {
  dueReminders: readonly RecurringRuleListItem[];
  onRecord: (item: RecurringRuleListItem) => void;
  onSkip: (item: RecurringRuleListItem) => void;
}

export function DueRemindersSection({
  dueReminders,
  onRecord,
  onSkip,
}: DueRemindersSectionProps) {
  const theme = useAppTheme();
  useCurrencyConfig();

  if (dueReminders.length === 0) {
    return null;
  }

  return (
    <View
      style={{
        backgroundColor: theme.colors.bg.surface,
        borderBottomWidth: theme.touch.hairline,
        borderBottomColor: theme.colors.border.hairline,
      }}
    >
      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.sm,
          backgroundColor: theme.colors.bg.subtle,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        }}
      >
        <Text style={[theme.typography.sectionTitle, { color: theme.colors.money.warning }]}>
          {`Due now (${dueReminders.length})`}
        </Text>
      </View>

      {dueReminders.map((item) => {
        const title = item.note.trim() || item.categoryName || item.accountName;
        return (
          <View
            key={item.id}
            style={[
              styles.row,
              {
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.sm,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
                gap: theme.spacing.sm,
              },
            ]}
          >
            <View style={styles.info}>
              <Text
                numberOfLines={1}
                style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}
              >
                {`${title} · ${formatMoney(item.amountMinor)}`}
              </Text>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                {`Due ${format(new Date(item.nextDue), 'd MMM')} · ${item.accountName}`}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => onSkip(item)}
              style={[
                styles.actionBtn,
                {
                  minHeight: theme.touch.minTarget,
                  paddingHorizontal: theme.spacing.md,
                  borderRadius: theme.radius.compact,
                  borderWidth: theme.touch.hairline,
                  borderColor: theme.colors.border.hairline,
                },
              ]}
            >
              <Text style={[theme.typography.metaMedium, { color: theme.colors.ink.secondary }]}>
                Skip
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.rippleOnAccent }}
              onPress={() => onRecord(item)}
              style={[
                styles.actionBtn,
                {
                  minHeight: theme.touch.minTarget,
                  paddingHorizontal: theme.spacing.md,
                  borderRadius: theme.radius.compact,
                  backgroundColor: theme.colors.accent,
                },
              ]}
            >
              <Text style={[theme.typography.metaMedium, { color: theme.colors.onAccent }]}>
                Record
              </Text>
            </Pressable>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  info: {
    flex: 1,
    gap: 2,
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
