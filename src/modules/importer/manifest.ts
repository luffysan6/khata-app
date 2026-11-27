import type { ModuleManifest } from '@/core';

export const importerModuleManifest: ModuleManifest = {
  id: 'importer',
  name: 'Statement Importer',
  routes: [{ path: '/import', title: 'Import statement' }],
  settingsSections: [
    {
      id: 'importer',
      title: 'Import statement',
      subtitle: 'Offline CSV or pasted bank & UPI entries',
      route: '/import',
      order: 2.5,
    },
  ],
};
