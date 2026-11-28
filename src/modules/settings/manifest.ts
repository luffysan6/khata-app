import {
  isWarmResetSuppressed,
  useCurrencyStore,
  useThemePreferenceStore,
  type ModuleManifest,
} from '@/core';
import { useAppLockStore } from './app-lock';
import { getAppLockEnabled, getCurrencyConfig, getThemePreference } from './service';

const WARM_RESET_THRESHOLD_MS = 30_000;

export const settingsModuleManifest: ModuleManifest = {
  id: 'settings',
  name: 'Settings',
  tabs: [
    {
      id: 'more',
      label: 'More',
      route: '/more',
      order: 4,
      icon: 'more-horiz',
    },
  ],
  onAppReady: async () => {
    const [pref, lockEnabled, currency] = await Promise.all([
      getThemePreference(),
      getAppLockEnabled(),
      getCurrencyConfig(),
    ]);
    useThemePreferenceStore.getState().setPreference(pref);
    useAppLockStore.getState().setEnabled(lockEnabled);
    useCurrencyStore.getState().setCurrency(currency);
  },
  onForegroundResume: ({ elapsedMs, cold }) => {
    if (!cold && elapsedMs > WARM_RESET_THRESHOLD_MS && !isWarmResetSuppressed()) {
      useAppLockStore.getState().lockIfEnabled();
    }
  },
};
