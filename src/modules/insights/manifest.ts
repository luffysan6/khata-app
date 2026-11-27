import type { ModuleManifest } from '@/core';

export const insightsModuleManifest: ModuleManifest = {
  id: 'insights',
  name: 'Insights',
  routes: [{ path: '/insights', title: 'Spending insights' }],
  settingsSections: [
    {
      id: 'insights',
      title: 'Spending insights',
      subtitle: 'Category trends, budget pace & cashflow',
      route: '/insights',
      order: 0.5,
    },
  ],
};
