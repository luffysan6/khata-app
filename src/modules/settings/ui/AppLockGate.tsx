import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAppTheme } from '@/core';
import { authenticateWithDevice, useAppLockStore } from '../app-lock';

export function AppLockGate({ children }: { children: ReactNode }) {
  const theme = useAppTheme();
  const enabled = useAppLockStore((s) => s.enabled);
  const unlocked = useAppLockStore((s) => s.unlocked);
  const setUnlocked = useAppLockStore((s) => s.setUnlocked);

  const [error, setError] = useState<string | null>(null);
  const [authenticating, setAuthenticating] = useState(false);

  const runAuth = async () => {
    if (authenticating) {
      return;
    }
    setAuthenticating(true);
    setError(null);
    try {
      const res = await authenticateWithDevice('Unlock Ledger');
      if (res.success) {
        setUnlocked(true);
      } else if (res.error) {
        setError(res.error);
      }
    } finally {
      setAuthenticating(false);
    }
  };

  useEffect(() => {
    if (enabled && !unlocked) {
      runAuth().catch(() => undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, unlocked]);

  if (!enabled || unlocked) {
    return <>{children}</>;
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <View style={[styles.center, { padding: theme.spacing.xl, gap: theme.spacing.md }]}>
        <MaterialIcons name="lock-outline" size={32} color={theme.colors.ink.secondary} />
        <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
          Ledger is locked
        </Text>
        <Text
          style={[
            theme.typography.meta,
            { color: theme.colors.ink.muted, textAlign: 'center' },
          ]}
        >
          {error ?? 'Authenticate to view ledger, budgets, and accounts.'}
        </Text>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.rippleOnAccent }}
          onPress={runAuth}
          disabled={authenticating}
          style={[
            styles.btn,
            {
              minHeight: 52,
              paddingHorizontal: theme.spacing.xl,
              borderRadius: theme.radius.control,
              backgroundColor: theme.colors.accent,
              marginTop: theme.spacing.sm,
            },
          ]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
            Unlock
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
