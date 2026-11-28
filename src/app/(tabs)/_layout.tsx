import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { moduleRegistry, useAppTheme } from '@/core';
import { registerModules } from '@/modules';
import { AppLockGate } from '@/modules/settings';

export default function TabsLayout() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

  registerModules();
  const tabs = moduleRegistry.getTabs();

  const resolveIconColor = (color: unknown): string =>
    typeof color === 'string' ? color : theme.colors.ink.muted;

  return (
    <AppLockGate>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: theme.colors.accentInk,
          tabBarInactiveTintColor: theme.colors.ink.muted,
          tabBarStyle: {
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderTopColor: theme.colors.border.hairline,
            elevation: 0,
            height: 60 + insets.bottom,
            paddingBottom: Math.max(theme.spacing.sm, insets.bottom),
            paddingTop: theme.spacing.xs,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '600',
          },
        }}
      >
        {tabs.map((tab) => (
          <Tabs.Screen
            key={tab.id}
            name={tab.id}
            options={{
              title: tab.label,
              tabBarIcon: ({ color, size }) => (
                <MaterialIcons
                  name={tab.icon as never}
                  size={size}
                  color={resolveIconColor(color)}
                />
              ),
            }}
          />
        ))}
      </Tabs>
    </AppLockGate>
  );
}
