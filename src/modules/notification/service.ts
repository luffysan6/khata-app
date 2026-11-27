import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { initializeDatabase, moduleRegistry, recordDiagnostic } from '@/core';
import { parseQuickEntry } from '@/modules/parser';
import { materializeDueRecurringRules } from '@/modules/recurring';
import {
  getCurrencyConfig,
  getNotificationLockscreenVisible,
  getNotificationShowBudget,
} from '@/modules/settings';
import { createTransaction } from '@/modules/transactions';
import {
  ACTION_IDS,
  NOTIFICATION_CATEGORY_ID,
  NOTIFICATION_CHANNEL_ID,
  ONGOING_NOTIFICATION_ID,
} from './constants';
import { getTodayAndMonthExpenseTotals } from './repo';
import { buildOngoingNotificationContent, formatSavedFeedbackTitle } from './summary';

let setupPromise: Promise<void> | null = null;
let feedbackLockUntil = 0;
let lastHandledSignature = '';
let lastHandledAt = 0;

export function resetNotificationChannelSetup(): void {
  setupPromise = null;
}

export async function hasNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  const perms = await Notifications.getPermissionsAsync();
  return perms.granted;
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  const existing = await Notifications.getPermissionsAsync();
  if (existing.granted) {
    return true;
  }
  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function ensureChannelAndCategory(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }

  if (!setupPromise) {
    setupPromise = (async () => {
      if (Platform.OS === 'android') {
        const lockscreenVisible = await getNotificationLockscreenVisible().catch(() => false);
        await Notifications.setNotificationChannelAsync(NOTIFICATION_CHANNEL_ID, {
          name: 'Quick capture',
          description: 'Persistent silent notification for quick expense and income entry',
          importance: Notifications.AndroidImportance.LOW,
          sound: null,
          enableVibrate: false,
          enableLights: false,
          showBadge: false,
          lockscreenVisibility: lockscreenVisible
            ? Notifications.AndroidNotificationVisibility.PUBLIC
            : Notifications.AndroidNotificationVisibility.SECRET,
        });
      }

      await Notifications.setNotificationCategoryAsync(NOTIFICATION_CATEGORY_ID, [
        {
          identifier: ACTION_IDS.ADD_EXPENSE,
          buttonTitle: 'Expense',
          textInput: {
            submitButtonTitle: 'Save',
            placeholder: '250 chai',
          },
          options: {
            opensAppToForeground: false,
          },
        },
        {
          identifier: ACTION_IDS.ADD_INCOME,
          buttonTitle: 'Income',
          textInput: {
            submitButtonTitle: 'Save',
            placeholder: '5000 salary',
          },
          options: {
            opensAppToForeground: false,
          },
        },
        {
          identifier: ACTION_IDS.OPEN_CAPTURE,
          buttonTitle: 'Details',
          options: {
            opensAppToForeground: true,
          },
        },
      ]);
    })().catch((err) => {
      setupPromise = null;
      throw err;
    });
  }

  await setupPromise;
}

async function computeSummaryContent() {
  const [totals, showBudget] = await Promise.all([
    getTodayAndMonthExpenseTotals(),
    getNotificationShowBudget().catch(() => true),
    getCurrencyConfig().catch(() => undefined),
  ]);
  const contributors = showBudget ? moduleRegistry.getNotificationSummaryContributors() : [];
  return buildOngoingNotificationContent(totals.todayMinor, totals.monthMinor, contributors);
}

function buildOngoingNotificationPayload(title: string, body?: string) {
  return {
    title,
    body: body ?? null,
    categoryIdentifier: NOTIFICATION_CATEGORY_ID,
    sticky: true,
    autoDismiss: false,
    sound: false,
    priority: Notifications.AndroidNotificationPriority.LOW,
    data: {
      kind: 'ongoing_capture',
      route: '/capture',
    },
  };
}

export async function refreshOngoingNotification(overrideTitle?: string): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  // Do not overwrite transient save/error feedback before the 2.8s feedback window elapses.
  if (!overrideTitle && Date.now() < feedbackLockUntil) {
    return false;
  }

  const granted = await hasNotificationPermission();
  if (!granted) {
    return false;
  }

  await initializeDatabase();
  await ensureChannelAndCategory();

  const content = await computeSummaryContent();

  await Notifications.cancelScheduledNotificationAsync(ONGOING_NOTIFICATION_ID).catch(
    () => undefined
  );

  await Notifications.scheduleNotificationAsync({
    identifier: ONGOING_NOTIFICATION_ID,
    content: buildOngoingNotificationPayload(overrideTitle ?? content.title, content.body),
    trigger:
      Platform.OS === 'android'
        ? { channelId: NOTIFICATION_CHANNEL_ID }
        : null,
  });

  return true;
}

/**
 * Schedules native OS notification replacement after 3s so transient inline save feedback
 * automatically reverts to the summary even if the headless background task exits immediately.
 */
async function scheduleNativeFeedbackRestore(): Promise<void> {
  if (Platform.OS === 'web') {
    return;
  }
  feedbackLockUntil = Date.now() + 2800;

  try {
    const content = await computeSummaryContent();
    await Notifications.scheduleNotificationAsync({
      identifier: ONGOING_NOTIFICATION_ID,
      content: buildOngoingNotificationPayload(content.title, content.body),
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        repeats: false,
        channelId: Platform.OS === 'android' ? NOTIFICATION_CHANNEL_ID : undefined,
      },
    });
  } catch (err: unknown) {
    recordDiagnostic('notification.feedbackRestore', err);
  }
}

export interface InlineReplyResult {
  handled: boolean;
  saved: boolean;
}

export async function handleInlineNotificationResponse(
  actionIdentifier: string,
  userText?: string
): Promise<InlineReplyResult> {
  const now = Date.now();
  const signature = `${actionIdentifier}::${userText ?? ''}`;
  if (signature === lastHandledSignature && now - lastHandledAt < 1500) {
    return { handled: true, saved: false };
  }
  lastHandledSignature = signature;
  lastHandledAt = now;

  if (actionIdentifier === ACTION_IDS.BOOT_REPOST) {
    await refreshOngoingNotification();
    return { handled: true, saved: false };
  }

  if (
    actionIdentifier !== ACTION_IDS.ADD_EXPENSE &&
    actionIdentifier !== ACTION_IDS.ADD_INCOME
  ) {
    return { handled: false, saved: false };
  }

  await initializeDatabase();
  await getCurrencyConfig().catch(() => undefined);
  await materializeDueRecurringRules().catch((err: unknown) => {
    recordDiagnostic('notification.materializeRecurring', err);
  });

  const forcedType = actionIdentifier === ACTION_IDS.ADD_INCOME ? 'income' : 'expense';
  const parsed = await parseQuickEntry(userText ?? '', { forcedType });

  if (parsed.amountMinor === null || parsed.amountMinor <= 0 || !parsed.accountId) {
    feedbackLockUntil = Date.now() + 2800;
    await refreshOngoingNotification("Couldn't find an amount");
    await scheduleNativeFeedbackRestore();
    return { handled: true, saved: false };
  }

  // Prevent transaction.created listener from overwriting the brief save confirmation.
  feedbackLockUntil = Date.now() + 2800;

  await createTransaction({
    type: parsed.type,
    amountMinor: parsed.amountMinor,
    accountId: parsed.accountId,
    categoryId: parsed.categoryId,
    note: parsed.note,
    source: 'notification',
    needsReview: parsed.needsReview,
  });

  const feedbackTitle = formatSavedFeedbackTitle(parsed.amountMinor, parsed.categoryName);
  await refreshOngoingNotification(feedbackTitle);
  await scheduleNativeFeedbackRestore();

  return { handled: true, saved: true };
}
