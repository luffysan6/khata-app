import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { formatMoney } from '@/core';
import type { RecurringRuleListItem } from './schema';

const REMINDER_CHANNEL_ID = 'ledger_recurring_reminders';
const REMINDER_PREFIX = 'ledger-reminder:';

async function ensureReminderChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }
  await Notifications.setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
    name: 'Recurring reminders',
    description: 'Scheduled reminders for recurring bills and income',
    importance: Notifications.AndroidImportance.DEFAULT,
    enableVibrate: true,
    showBadge: true,
  });
}

/**
 * Replaces scheduled local reminder notifications for all active remind-only rules.
 */
export async function syncRecurringReminderNotifications(
  rules: readonly RecurringRuleListItem[],
  referenceMs: number = Date.now()
): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  try {
    const perms = await Notifications.getPermissionsAsync();
    if (!perms.granted) {
      return;
    }

    await ensureReminderChannel();

    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    for (const item of scheduled) {
      if (item.identifier.startsWith(REMINDER_PREFIX)) {
        await Notifications.cancelScheduledNotificationAsync(item.identifier);
      }
    }

    for (const rule of rules) {
      if (!rule.active || rule.mode !== 'remind_only' || rule.nextDue <= referenceMs) {
        continue;
      }

      const label =
        rule.note ||
        rule.categoryName ||
        (rule.type === 'transfer'
          ? `${rule.accountName} to ${rule.toAccountName ?? 'Account'}`
          : 'Recurring entry');

      await Notifications.scheduleNotificationAsync({
        identifier: `${REMINDER_PREFIX}${rule.id}`,
        content: {
          title: `Due: ${label}`,
          body: `${formatMoney(rule.amountMinor)} · ${rule.accountName}`,
          sound: true,
          data: {
            kind: 'recurring_reminder',
            ruleId: rule.id,
            route: '/recurring',
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: rule.nextDue,
          channelId: Platform.OS === 'android' ? REMINDER_CHANNEL_ID : undefined,
        },
      });
    }
  } catch {
    // Scheduling reminders should never block rule persistence or startup.
  }
}
