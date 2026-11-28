import { isWarmResetSuppressed, type ModuleManifest } from '@/core';
import { useCaptureStore } from './store';

const WARM_RESET_THRESHOLD_MS = 30_000;

export const captureModuleManifest: ModuleManifest = {
  id: 'capture',
  name: 'Capture',
  routes: [{ path: '/capture', title: 'Capture' }],
  quickActions: [
    {
      id: 'add_expense',
      title: 'Add expense',
      icon: 'add',
      route: '/capture',
      params: { type: 'expense' },
      order: 1,
    },
    {
      id: 'add_income',
      title: 'Add income',
      icon: 'add',
      route: '/capture',
      params: { type: 'income' },
      order: 2,
    },
  ],
  onForegroundResume: ({ elapsedMs, cold, navigate }) => {
    if (!cold && elapsedMs > WARM_RESET_THRESHOLD_MS && !isWarmResetSuppressed()) {
      useCaptureStore.getState().bumpSession('expense');
      navigate('/capture');
    }
  },
};
