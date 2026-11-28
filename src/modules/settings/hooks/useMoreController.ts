import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import {
  DEFAULT_CURRENCY_CONFIG,
  eventBus,
  recordDiagnostic,
  useThemePreferenceStore,
  type CurrencyConfig,
  type ThemePreference,
} from '@/core';
import {
  refreshOngoingNotification,
  requestNotificationPermission,
} from '@/modules/notification';
import { authenticateWithDevice, useAppLockStore } from '../app-lock';
import {
  getAppLockEnabled,
  getCurrencyConfig,
  getNotificationLockscreenVisible,
  getNotificationShowBudget,
  getStayOpenAfterSave,
  getThemePreference,
  setAppLockEnabled,
  setCurrencyConfig,
  setNotificationLockscreenVisible,
  setNotificationShowBudget,
  setStayOpenAfterSave,
  setThemePreference,
} from '../service';

export function useMoreController() {
  const preference = useThemePreferenceStore((s) => s.preference);
  const setPreference = useThemePreferenceStore((s) => s.setPreference);
  const setAppLockStoreEnabled = useAppLockStore((s) => s.setEnabled);
  const setAppLockUnlocked = useAppLockStore((s) => s.setUnlocked);

  const [stayOpen, setStayOpen] = useState(false);
  const [appLock, setAppLock] = useState(false);
  const [showBudget, setShowBudget] = useState(true);
  const [lockscreenVisible, setLockscreenVisible] = useState(false);
  const [currency, setCurrency] = useState<CurrencyConfig>(DEFAULT_CURRENCY_CONFIG);
  const [currencySheetOpen, setCurrencySheetOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      const [stay, lock, budget, lockscreen, cur, themePref] = await Promise.all([
        getStayOpenAfterSave(),
        getAppLockEnabled(),
        getNotificationShowBudget(),
        getNotificationLockscreenVisible(),
        getCurrencyConfig(),
        getThemePreference(),
      ]);
      setStayOpen(stay);
      setAppLock(lock);
      setShowBudget(budget);
      setLockscreenVisible(lockscreen);
      setCurrency(cur);
      setPreference(themePref);
      setErrorMessage(null);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('settings.load', err));
    }
  }, [setPreference]);

  useFocusEffect(
    useCallback(() => {
      void loadSettings();
    }, [loadSettings])
  );

  useEffect(() => {
    const refresh = () => void loadSettings();
    const unsubs = [
      eventBus.on('settings.updated', refresh),
      eventBus.on('transactions.bulkChanged', refresh),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadSettings]);

  const toggleStayOpen = useCallback(async (next: boolean) => {
    setStayOpen(next);
    try {
      await setStayOpenAfterSave(next);
      setErrorMessage(null);
    } catch (err: unknown) {
      setStayOpen(!next);
      setErrorMessage(recordDiagnostic('settings.stayOpen', err));
    }
  }, []);

  const toggleAppLock = useCallback(
    async (next: boolean) => {
      try {
        const auth = await authenticateWithDevice(
          next ? 'Verify identity to enable App Lock' : 'Verify identity to disable App Lock'
        );
        if (!auth.success) {
          setErrorMessage(auth.error ?? 'Authentication cancelled');
          return;
        }
        await setAppLockEnabled(next);
        setAppLockStoreEnabled(next);
        setAppLockUnlocked(true);
        setAppLock(next);
        setErrorMessage(null);
      } catch (err: unknown) {
        setErrorMessage(recordDiagnostic('settings.appLock', err));
      }
    },
    [setAppLockStoreEnabled, setAppLockUnlocked]
  );

  const toggleShowBudget = useCallback(async (next: boolean) => {
    setShowBudget(next);
    try {
      await setNotificationShowBudget(next);
      setErrorMessage(null);
    } catch (err: unknown) {
      setShowBudget(!next);
      setErrorMessage(recordDiagnostic('settings.showBudget', err));
    }
  }, []);

  const toggleLockscreen = useCallback(async (next: boolean) => {
    setLockscreenVisible(next);
    try {
      await setNotificationLockscreenVisible(next);
      setErrorMessage(null);
    } catch (err: unknown) {
      setLockscreenVisible(!next);
      setErrorMessage(recordDiagnostic('settings.lockscreen', err));
    }
  }, []);

  const changeCurrency = useCallback(async (next: CurrencyConfig) => {
    const prev = currency;
    setCurrency(next);
    try {
      await setCurrencyConfig(next);
      setErrorMessage(null);
    } catch (err: unknown) {
      setCurrency(prev);
      setErrorMessage(recordDiagnostic('settings.currency', err));
    }
  }, [currency]);

  const changeTheme = useCallback(
    async (next: ThemePreference) => {
      const prev = preference;
      setPreference(next);
      try {
        await setThemePreference(next);
        setErrorMessage(null);
      } catch (err: unknown) {
        setPreference(prev);
        setErrorMessage(recordDiagnostic('settings.theme', err));
      }
    },
    [preference, setPreference]
  );

  const handleRepostNotification = useCallback(async () => {
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const granted = await requestNotificationPermission();
      if (!granted) {
        setErrorMessage('Notification permission is denied in Android settings');
        return;
      }
      const posted = await refreshOngoingNotification();
      setStatusMessage(
        posted ? 'Quick capture notification refreshed' : 'Quick notification requires mobile build'
      );
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('settings.repostNotification', err));
    }
  }, []);

  return {
    stayOpen,
    appLock,
    showBudget,
    lockscreenVisible,
    currency,
    currencySheetOpen,
    setCurrencySheetOpen,
    preference,
    statusMessage,
    errorMessage,
    toggleStayOpen,
    toggleAppLock,
    toggleShowBudget,
    toggleLockscreen,
    changeCurrency,
    changeTheme,
    handleRepostNotification,
  };
}
