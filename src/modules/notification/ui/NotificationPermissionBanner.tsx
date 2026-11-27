import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useAppTheme } from '@/core';
import {
  getNotificationPromptDismissed,
  setNotificationPromptDismissed,
} from '@/modules/settings';
import {
  hasNotificationPermission,
  refreshOngoingNotification,
  requestNotificationPermission,
} from '../service';

export function NotificationPermissionBanner() {
  const theme = useAppTheme();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    let active = true;
    (async () => {
      const [granted, dismissed] = await Promise.all([
        hasNotificationPermission(),
        getNotificationPromptDismissed(),
      ]);
      if (active && !granted && !dismissed) {
        setVisible(true);
      }
    })().catch(() => undefined);

    return () => {
      active = false;
    };
  }, []);

  if (!visible) {
    return null;
  }

  const handleEnable = async () => {
    const granted = await requestNotificationPermission();
    await setNotificationPromptDismissed(true);
    setVisible(false);
    if (granted) {
      await refreshOngoingNotification();
    }
  };

  const handleDismiss = async () => {
    await setNotificationPromptDismissed(true);
    setVisible(false);
  };

  return (
    <View
      style={[
        styles.banner,
        {
          marginHorizontal: theme.spacing.lg,
          marginTop: theme.spacing.xs,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          borderRadius: theme.radius.compact,
          borderWidth: theme.touch.hairline,
          borderColor: theme.colors.border.hairline,
          backgroundColor: theme.colors.bg.surface,
        },
      ]}
    >
      <Text
        style={[
          theme.typography.meta,
          styles.message,
          { color: theme.colors.ink.secondary },
        ]}
      >
        Keep a silent notification in your shade for instant entry without opening the app.
      </Text>
      <View style={[styles.actions, { gap: theme.spacing.sm }]}>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={handleDismiss}
          style={[styles.btn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            Not now
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={handleEnable}
          style={[styles.btn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.accentInk, fontWeight: '600' }]}>
            Enable
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  message: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  btn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
});
