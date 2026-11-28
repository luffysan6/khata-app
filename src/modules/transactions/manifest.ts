import type { ModuleManifest } from '@/core';
import { purgeExpiredDeletedTransactions } from './service';

export const transactionsModuleManifest: ModuleManifest = {
  id: 'transactions',
  name: 'Transactions',
  routes: [
    { path: '/ledger', title: 'Ledger' },
    { path: '/transaction/[id]', title: 'Transaction' },
    { path: '/search', title: 'Search' },
    { path: '/triage', title: 'Review entries' },
    { path: '/trash', title: 'Recently deleted' },
  ],
  tabs: [
    {
      id: 'ledger',
      label: 'Ledger',
      route: '/ledger',
      order: 1,
      icon: 'receipt-long',
    },
  ],
  settingsSections: [
    {
      id: 'trash',
      title: 'Recently deleted',
      subtitle: 'Restore or purge entries from the last 30 days',
      route: '/trash',
      order: 5,
    },
  ],
  onAppReady: async () => {
    await purgeExpiredDeletedTransactions();
  },
};
