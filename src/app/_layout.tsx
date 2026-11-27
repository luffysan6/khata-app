import * as Notifications from 'expo-notifications';
import * as QuickActions from 'expo-quick-actions';
import { useQuickActionCallback } from 'expo-quick-actions/hooks';
import { Stack, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import {
  initializeDatabase,
  isWarmResetSuppressed,
  recordDiagnostic,
  useAppTheme,
  useCurrencyStore,
  useThemePreferenceStore,
} from '@/core';
import { registerModules } from '@/modules';
import { useCaptureStore } from '@/modules/capture';
import {
  ACTION_IDS,
  handleInlineNotificationResponse,
  refreshOngoingNotification,
} from '@/modules/notification';
import { materializeDueRecurringRules } from '@/modules/recurring';
import {
  getAppLockEnabled,
  getCurrencyConfig,
  getThemePreference,
  useAppLockStore,
} from '@/modules/settings';
import { purgeExpiredDeletedTransactions } from '@/modules/transactions';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const WARM_RESET_THRESHOLD_MS = 30_000;
const FOREGROUND_REFRESH_COOLDOWN_MS = 15_000;

function LaunchBehaviorBridge({ ready }: { ready: boolean }) {
  const router = useRouter();
  const backgroundedAtRef = useRef<number | null>(null);
  const lastForegroundRefreshAtRef = useRef<number>(0);
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    QuickActions.setItems([
      {
        id: 'add_expense',
        title: 'Add expense',
        icon: 'add',
        params: { type: 'expense' },
      },
      {
        id: 'add_income',
        title: 'Add income',
        icon: 'add',
        params: { type: 'income' },
      },
    ]).catch(() => undefined);
  }, []);

  useQuickActionCallback((action) => {
    const nextType = action.params?.type === 'income' ? 'income' : 'expense';
    useCaptureStore.getState().bumpSession(nextType);
    router.replace('/capture');
  });

  useEffect(() => {
    if (!ready) {
      return;
    }

    lastForegroundRefreshAtRef.current = Date.now();
    purgeExpiredDeletedTransactions().catch((err: unknown) => {
      recordDiagnostic('app.purgeTrash', err);
    });
    materializeDueRecurringRules()
      .then(() => refreshOngoingNotification())
      .catch((err: unknown) => {
        recordDiagnostic('app.initialRefresh', err);
      });

    const routeFromResponse = (response: Notifications.NotificationResponse) => {
      const { actionIdentifier, userText } = response;
      if (
        actionIdentifier === ACTION_IDS.ADD_EXPENSE ||
        actionIdentifier === ACTION_IDS.ADD_INCOME
      ) {
        handleInlineNotificationResponse(actionIdentifier, userText).catch((err: unknown) => {
          recordDiagnostic('app.inlineNotification', err);
        });
        return;
      }

      if (response.notification.request.content.data?.kind === 'recurring_reminder') {
        router.push('/recurring');
        return;
      }

      if (
        actionIdentifier === ACTION_IDS.OPEN_CAPTURE ||
        (actionIdentifier === Notifications.DEFAULT_ACTION_IDENTIFIER &&
          response.notification.request.content.data?.kind === 'ongoing_capture')
      ) {
        useCaptureStore.getState().bumpSession('expense');
        router.replace('/capture');
      }
    };

    const responseSub = Notifications.addNotificationResponseReceivedListener(routeFromResponse);

    Notifications.getLastNotificationResponseAsync()
      .then((last) => {
        if (last) {
          routeFromResponse(last);
        }
      })
      .catch((err: unknown) => {
        recordDiagnostic('app.lastNotificationResponse', err);
      });

    return () => {
      responseSub.remove();
    };
  }, [ready, router]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prevState = appStateRef.current;
      appStateRef.current = nextState;

      if (prevState === 'active' && (nextState === 'background' || nextState === 'inactive')) {
        backgroundedAtRef.current = Date.now();
        return;
      }

      if (nextState === 'active') {
        const now = Date.now();
        if (now - lastForegroundRefreshAtRef.current >= FOREGROUND_REFRESH_COOLDOWN_MS) {
          lastForegroundRefreshAtRef.current = now;
          materializeDueRecurringRules()
            .then(() => refreshOngoingNotification())
            .catch((err: unknown) => {
              recordDiagnostic('app.foregroundRefresh', err);
            });
        }
        if (backgroundedAtRef.current !== null) {
          const elapsed = now - backgroundedAtRef.current;
          backgroundedAtRef.current = null;
          if (elapsed > WARM_RESET_THRESHOLD_MS && !isWarmResetSuppressed()) {
            useAppLockStore.getState().lockIfEnabled();
            useCaptureStore.getState().bumpSession('expense');
            router.replace('/capture');
          }
        }
      }
    });

    return () => {
      sub.remove();
    };
  }, [router]);

  return null;
}

export default function RootLayout() {
  const theme = useAppTheme();

  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(theme.colors.bg.canvas).catch(() => undefined);
  }, [theme.colors.bg.canvas]);

  useEffect(() => {
    let active = true;
    const unwireEvents = registerModules();

    initializeDatabase()
      .then(async () => {
        const [pref, lockEnabled, currency] = await Promise.all([
          getThemePreference(),
          getAppLockEnabled(),
          getCurrencyConfig(),
        ]);
        useThemePreferenceStore.getState().setPreference(pref);
        useAppLockStore.getState().setEnabled(lockEnabled);
        useCurrencyStore.getState().setCurrency(currency);
        if (active) {
          setReady(true);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setInitError(err instanceof Error ? err.message : 'Database initialization failed');
        }
      });

    return () => {
      active = false;
      unwireEvents();
    };
  }, []);

  useEffect(() => {
    if (ready || initError) {
      SplashScreen.hideAsync().catch(() => undefined);
    }
  }, [ready, initError]);

  if (initError) {
    return (
      <SafeAreaProvider>
        <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
        <View style={[styles.center, { backgroundColor: theme.colors.bg.canvas }]}>
          <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
            Storage unavailable
          </Text>
          <Text
            style={[
              theme.typography.meta,
              { color: theme.colors.money.danger, marginTop: theme.spacing.sm },
            ]}
          >
            {initError}
          </Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar style={theme.mode === 'dark' ? 'light' : 'dark'} />
        <LaunchBehaviorBridge ready={ready} />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.bg.canvas },
            animation: 'slide_from_right',
          }}
        />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
});
