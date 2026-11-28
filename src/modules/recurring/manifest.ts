import type { ModuleManifest } from '@/core';
import { materializeDueRecurringRules } from './service';

export const recurringModuleManifest: ModuleManifest = {
  id: 'recurring',
  name: 'Recurring',
  routes: [{ path: '/recurring', title: 'Recurring' }],
  settingsSections: [
    {
      id: 'recurring',
      title: 'Recurring & reminders',
      subtitle: 'Weekly, monthly, and yearly rules',
      route: '/recurring',
      order: 1,
    },
  ],
  onAppReady: async () => {
    await materializeDueRecurringRules();
  },
  onForegroundResume: async ({ refreshDue }) => {
    if (refreshDue) {
      await materializeDueRecurringRules();
    }
  },
  onNotificationResponse: (response, navigate) => {
    if (response.data?.kind === 'recurring_reminder') {
      navigate('/recurring');
      return true;
    }
    return false;
  },
};
