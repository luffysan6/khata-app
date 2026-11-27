import type { ModuleManifest } from '@/core';
import { getNotificationBudgetLine } from './service';

export const budgetsModuleManifest: ModuleManifest = {
  id: 'budgets',
  name: 'Budgets',
  routes: [{ path: '/budgets', title: 'Budgets' }],
  tabs: [
    {
      id: 'budgets',
      label: 'Budgets',
      route: '/budgets',
      order: 2,
      icon: 'donut-large',
    },
  ],
  notificationSummaryContributor: getNotificationBudgetLine,
};
