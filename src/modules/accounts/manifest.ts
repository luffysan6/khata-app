import type { ModuleManifest } from '@/core';

export const accountsModuleManifest: ModuleManifest = {
  id: 'accounts',
  name: 'Accounts',
  routes: [{ path: '/accounts', title: 'Accounts' }],
  tabs: [
    {
      id: 'accounts',
      label: 'Accounts',
      route: '/accounts',
      order: 3,
      icon: 'account-balance-wallet',
    },
  ],
};
