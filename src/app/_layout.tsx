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
  moduleRegistry,
  recordDiagnostic,
  useAppTheme,
} from '@/core';
import { registerModules } from '@/modules';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

const FOREGROUND_REFRESH_COOLDOWN_MS = 15_000;

function LaunchBehaviorBridge({ ready }: { ready: boolean }) {
  const router = useRouter();
  const backgroundedAtRef = useRef<number | null>(null);
  const lastForegroundRefreshAtRef = useRef<number>(0);
  const appStateRef = useRef(AppState.currentState);

  useEffect(() => {
    const items = moduleRegistry.getQuickActions().map((item) => ({
      id: item.id,
      title: item.title,
      icon: item.icon,
      params: { route: item.route, ...(item.params ?? {}) },
    }));
    QuickActions.setItems(items).catch(() => undefined);
  }, []);

  useQuickActionCallback((action) => {
    const route = typeof action.params?.route === 'string' ? action.params.route : '/capture';
    const nextType = action.params?.type === 'income' ? 'income' : 'expense';
    router.replace(`${route}?type=${nextType}&reset=${Date.now()}` as never);
  });

  useEffect(() => {
    if (!ready) {
      return;
    }

    lastForegroundRefreshAtRef.current = Date.now();
    moduleRegistry.runAppReadyHooks((moduleId, err) => {
      recordDiagnostic(`app.ready.${moduleId}`, err);
    });

    const routeFromResponse = (response: Notifications.NotificationResponse) => {
      const payload = {
        actionIdentifier: response.actionIdentifier,
        userText: response.userText,
        data: (response.notification.request.content.data ?? {}) as Record<string, unknown>,
      };
      moduleRegistry
        .dispatchNotificationResponse(payload, (route) => {
          if (route.startsWith('/capture')) {
            router.replace(route as never);
          } else {
            router.push(route as never);
          }
        })
        .catch((err: unknown) => {
          recordDiagnostic('app.notificationResponse', err);
        });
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
        const refreshDue =
          now - lastForegroundRefreshAtRef.current >= FOREGROUND_REFRESH_COOLDOWN_MS;
        if (refreshDue) {
          lastForegroundRefreshAtRef.current = now;
        }
        const elapsedMs =
          backgroundedAtRef.current !== null ? now - backgroundedAtRef.current : 0;
        backgroundedAtRef.current = null;

        moduleRegistry.runForegroundResumeHooks(
          {
            elapsedMs,
            cold: false,
            refreshDue,
            navigate: (route) => router.replace(route as never),
          },
          (moduleId, err) => {
            recordDiagnostic(`app.resume.${moduleId}`, err);
          }
        );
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
        await moduleRegistry.runAppReadyHooks((moduleId, err) => {
          recordDiagnostic(`app.init.${moduleId}`, err);
        });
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
