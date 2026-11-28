import * as Notifications from 'expo-notifications';
import { createElement } from 'react';

import type { ModuleManifest } from '@/core';
import { ACTION_IDS } from './constants';
import {
  handleInlineNotificationResponse,
  refreshOngoingNotification,
  resetNotificationChannelSetup,
} from './service';
import { NotificationPermissionBanner } from './ui/NotificationPermissionBanner';

export const notificationModuleManifest: ModuleManifest = {
  id: 'notification',
  name: 'Notification',
  bannerContributors: [
    {
      id: 'notification.permission',
      slot: 'capture.top',
      order: 1,
      render: () => createElement(NotificationPermissionBanner),
    },
  ],
  onAppReady: async () => {
    await refreshOngoingNotification();
  },
  onForegroundResume: async ({ refreshDue }) => {
    if (refreshDue) {
      await refreshOngoingNotification();
    }
  },
  onNotificationResponse: async (response, navigate) => {
    const { actionIdentifier, userText, data } = response;
    if (
      actionIdentifier === ACTION_IDS.ADD_EXPENSE ||
      actionIdentifier === ACTION_IDS.ADD_INCOME
    ) {
      await handleInlineNotificationResponse(actionIdentifier, userText);
      return true;
    }

    if (
      actionIdentifier === ACTION_IDS.OPEN_CAPTURE ||
      (actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER &&
        data?.kind === 'ongoing_capture')
    ) {
      navigate(`/capture?reset=${Date.now()}`);
      return true;
    }

    return false;
  },
  onEvent: {
    'transaction.created': async () => {
      await refreshOngoingNotification();
    },
    'transaction.updated': async () => {
      await refreshOngoingNotification();
    },
    'transaction.deleted': async () => {
      await refreshOngoingNotification();
    },
    'notification.refreshRequested': async () => {
      await refreshOngoingNotification();
    },
    'settings.updated': async (payload) => {
      if (
        payload.key === 'notification.lockScreenVisible' ||
        payload.key === 'notification.showBudgetLine'
      ) {
        resetNotificationChannelSetup();
        await refreshOngoingNotification();
      }
    },
  },
};
