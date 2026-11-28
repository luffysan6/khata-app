import type { ModuleManifest } from '@/core';
import { seedAccountsIfEmpty } from './service';

export const accountsModuleManifest: ModuleManifest = {
  id: 'accounts',
  name: 'Accounts',
  routes: [{ path: '/accounts', title: 'Accounts' }],
  seed: seedAccountsIfEmpty,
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
