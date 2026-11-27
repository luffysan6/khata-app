import type { ModuleManifest } from '@/core';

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
};
