import type { ModuleManifest } from '@/core';

export const exportModuleManifest: ModuleManifest = {
  id: 'export',
  name: 'Export & Backup',
  routes: [{ path: '/export', title: 'Export & backup' }],
  settingsSections: [
    {
      id: 'export',
      title: 'Export & backup',
      subtitle: 'CSV spreadsheet, JSON backup & restore',
      route: '/export',
      order: 2,
    },
  ],
};
