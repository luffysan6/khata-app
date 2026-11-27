import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppTheme } from '@/core';
import { AppLockGate } from '@/modules/settings';

export default function TabsLayout() {
  const theme = useAppTheme();
  const insets = useSafeAreaInsets();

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
            height: 56 + insets.bottom,
            paddingBottom: Math.max(8, insets.bottom),
            paddingTop: 4,
          },
          tabBarLabelStyle: {
            fontSize: 12,
            fontWeight: '500',
          },
        }}
      >
        <Tabs.Screen
          name="ledger"
          options={{
            title: 'Ledger',
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="receipt-long" size={size} color={resolveIconColor(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="budgets"
          options={{
            title: 'Budgets',
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="donut-large" size={size} color={resolveIconColor(color)} />
            ),
          }}
        />
        <Tabs.Screen
          name="accounts"
          options={{
            title: 'Accounts',
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons
                name="account-balance-wallet"
                size={size}
                color={resolveIconColor(color)}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="more"
          options={{
            title: 'More',
            tabBarIcon: ({ color, size }) => (
              <MaterialIcons name="more-horiz" size={size} color={resolveIconColor(color)} />
            ),
          }}
        />
      </Tabs>
    </AppLockGate>
  );
}
