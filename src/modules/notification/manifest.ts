import type { ModuleManifest } from '@/core';
import { refreshOngoingNotification, resetNotificationChannelSetup } from './service';

export const notificationModuleManifest: ModuleManifest = {
  id: 'notification',
  name: 'Notification',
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
