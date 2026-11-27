import * as LocalAuthentication from 'expo-local-authentication';
import { create } from 'zustand';

import { withWarmResetSuppressed } from '@/core';

interface AppLockState {
  enabled: boolean;
  unlocked: boolean;
  setEnabled: (enabled: boolean) => void;
  setUnlocked: (unlocked: boolean) => void;
  lockIfEnabled: () => void;
}

export const useAppLockStore = create<AppLockState>((set) => ({
  enabled: false,
  unlocked: false,
  setEnabled: (enabled) => set({ enabled }),
  setUnlocked: (unlocked) => set({ unlocked }),
  lockIfEnabled: () =>
    set((state) => (state.enabled ? { unlocked: false } : state)),
}));

export async function authenticateWithDevice(promptMessage: string): Promise<{
  success: boolean;
  error?: string;
}> {
  const hasHardware = await LocalAuthentication.hasHardwareAsync();
  const isEnrolled = await LocalAuthentication.isEnrolledAsync();

  if (!hasHardware && !isEnrolled) {
    return { success: false, error: 'No device PIN or biometrics configured' };
  }

  const res = await withWarmResetSuppressed(() =>
    LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel: 'Cancel',
      disableDeviceFallback: false,
    })
  );

  return res.success
    ? { success: true }
    : { success: false, error: 'Authentication cancelled' };
}
