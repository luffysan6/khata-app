import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { BACKGROUND_NOTIFICATION_TASK } from './constants';
import { handleInlineNotificationResponse } from './service';

if (Platform.OS !== 'web') {
  if (!TaskManager.isTaskDefined(BACKGROUND_NOTIFICATION_TASK)) {
    TaskManager.defineTask<Notifications.NotificationTaskPayload>(
      BACKGROUND_NOTIFICATION_TASK,
      async ({ data, error }) => {
        if (error || !data) {
          return Notifications.BackgroundNotificationTaskResult.Failed;
        }

        if ('actionIdentifier' in data) {
          const response = data as Notifications.NotificationResponse;
          const result = await handleInlineNotificationResponse(
            response.actionIdentifier,
            response.userText
          );
          return result.saved
            ? Notifications.BackgroundNotificationTaskResult.NewData
            : Notifications.BackgroundNotificationTaskResult.NoData;
        }

        return Notifications.BackgroundNotificationTaskResult.NoData;
      }
    );
  }

  Notifications.registerTaskAsync(BACKGROUND_NOTIFICATION_TASK).catch(() => undefined);
}
