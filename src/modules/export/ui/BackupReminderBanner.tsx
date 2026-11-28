import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { eventBus, recordDiagnostic, useAppTheme } from '@/core';
import {
  shouldShowMonthlyBackupReminder,
  snoozeMonthlyBackupReminder,
} from '../service';

export function BackupReminderBanner() {
  const theme = useAppTheme();
  const router = useRouter();
  const [visible, setVisible] = useState(false);

  const checkReminder = useCallback(async () => {
    try {
      const due = await shouldShowMonthlyBackupReminder();
      setVisible(due);
    } catch (err: unknown) {
      recordDiagnostic('export.reminderCheck', err);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      checkReminder();
    }, [checkReminder])
  );

  useEffect(() => {
    const unsubs = [
      eventBus.on('transaction.created', () => {
        checkReminder();
      }),
      eventBus.on('transactions.bulkChanged', () => {
        checkReminder();
      }),
      eventBus.on('settings.updated', (payload) => {
        if (
          payload.key === 'backup.lastExportedAt' ||
          payload.key === 'backup.reminderSnoozedAt'
        ) {
          checkReminder();
        }
      }),
    ];
    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [checkReminder]);

  if (!visible) {
    return null;
  }

  const handleSnooze = () => {
    setVisible(false);
    snoozeMonthlyBackupReminder().catch((err: unknown) => {
      recordDiagnostic('export.snoozeReminder', err);
    });
  };

  return (
    <View
      style={[
        styles.banner,
        {
          paddingHorizontal: theme.spacing.lg,
          minHeight: theme.touch.minTarget,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[theme.typography.meta, { color: theme.colors.ink.secondary, flex: 1 }]}
      >
        Back up ledger locally (monthly reminder)
      </Text>
      <View style={[styles.actions, { gap: theme.spacing.xs }]}>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={handleSnooze}
          style={[
            styles.action,
            { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm },
          ]}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Later</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => router.push('/export')}
          style={[
            styles.action,
            { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm },
          ]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
            Export
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  action: {
    justifyContent: 'center',
  },
});
