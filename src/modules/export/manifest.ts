import { createElement } from 'react';

import type { ModuleManifest } from '@/core';
import { BackupReminderBanner } from './ui/BackupReminderBanner';

export const exportModuleManifest: ModuleManifest = {
  id: 'export',
  name: 'Export & Backup',
  routes: [{ path: '/export', title: 'Export & backup' }],
  settingsSections: [
    {
      id: 'export',
      title: 'Export & backup',
      subtitle: 'CSV spreadsheet, JSON/ZIP backup & restore',
      route: '/export',
      order: 2,
    },
  ],
  bannerContributors: [
    {
      id: 'export.monthlyReminder',
      slot: 'ledger.top',
      order: 1,
      render: () => createElement(BackupReminderBanner),
    },
  ],
};
