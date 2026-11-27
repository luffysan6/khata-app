import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ScreenHeader,
  SegmentedControl,
  eventBus,
  moduleRegistry,
  recordDiagnostic,
  useAppTheme,
  useCurrencyConfig,
  useCurrencyStore,
  useThemePreferenceStore,
  type CurrencyConfig,
  type ThemePreference,
} from '@/core';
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
import { CurrencyPickerSheet } from './CurrencyPickerSheet';

const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string }> = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function MoreScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const themePreference = useThemePreferenceStore((s) => s.preference);
  const setThemePreferenceStore = useThemePreferenceStore((s) => s.setPreference);
  const currency = useCurrencyConfig();
  const setCurrencyStore = useCurrencyStore((s) => s.setCurrency);
  const setAppLockStoreEnabled = useAppLockStore((s) => s.setEnabled);
  const setAppLockUnlocked = useAppLockStore((s) => s.setUnlocked);

  const [stayOpenAfterSave, setStayOpenState] = useState(false);
  const [appLockEnabled, setAppLockLocal] = useState(false);
  const [showBudgetInNotif, setShowBudgetInNotif] = useState(true);
  const [lockscreenNotif, setLockscreenNotif] = useState(false);
  const [currencySheetOpen, setCurrencySheetOpen] = useState(false);
  const [lockMessage, setLockMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const sections = moduleRegistry.getSettingsSections();

  useFocusEffect(
    useCallback(() => {
      Promise.all([
        getStayOpenAfterSave(),
        getAppLockEnabled(),
        getThemePreference(),
        getNotificationShowBudget(),
        getNotificationLockscreenVisible(),
        getCurrencyConfig(),
      ])
        .then(([stayOpen, lockOn, pref, showBudget, lockVisible, curr]) => {
          setErrorMessage(null);
          setStayOpenState(stayOpen);
          setAppLockLocal(lockOn);
          setThemePreferenceStore(pref);
          setShowBudgetInNotif(showBudget);
          setLockscreenNotif(lockVisible);
          setCurrencyStore(curr);
        })
        .catch((err: unknown) => {
          setErrorMessage(recordDiagnostic('more.load', err));
        });
    }, [setThemePreferenceStore, setCurrencyStore])
  );

  const handleToggleStayOpen = async (next: boolean) => {
    setStayOpenState(next);
    await setStayOpenAfterSave(next).catch((err: unknown) => {
      setErrorMessage(recordDiagnostic('more.stayOpen', err));
    });
  };

  const handleToggleShowBudget = async (next: boolean) => {
    setShowBudgetInNotif(next);
    await setNotificationShowBudget(next).catch((err: unknown) => {
      setErrorMessage(recordDiagnostic('more.showBudgetNotif', err));
    });
  };

  const handleToggleLockscreenNotif = async (next: boolean) => {
    setLockscreenNotif(next);
    await setNotificationLockscreenVisible(next).catch((err: unknown) => {
      setErrorMessage(recordDiagnostic('more.lockscreenNotif', err));
    });
  };

  const handleToggleAppLock = async (next: boolean) => {
    setLockMessage(null);
    if (next) {
      const auth = await authenticateWithDevice('Enable app lock');
      if (!auth.success) {
        setLockMessage(auth.error ?? 'Authentication required');
        return;
      }
      setAppLockLocal(true);
      setAppLockStoreEnabled(true);
      setAppLockUnlocked(true);
      await setAppLockEnabled(true);
      return;
    }

    const auth = await authenticateWithDevice('Disable app lock');
    if (!auth.success) {
      setLockMessage(auth.error ?? 'Authentication required');
      return;
    }
    setAppLockLocal(false);
    setAppLockStoreEnabled(false);
    setAppLockUnlocked(true);
    await setAppLockEnabled(false);
  };

  const handleThemeChange = async (next: ThemePreference) => {
    setThemePreferenceStore(next);
    await setThemePreference(next);
  };

  const handleCurrencyChange = async (next: CurrencyConfig) => {
    setCurrencyStore(next);
    await setCurrencyConfig(next).catch((err: unknown) => {
      setErrorMessage(recordDiagnostic('more.currency', err));
    });
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <ScreenHeader title="More" />

      <ScrollView contentContainerStyle={{ paddingBottom: 96 }}>
        <View
          style={{
            paddingHorizontal: theme.spacing.lg,
            paddingTop: theme.spacing.lg,
            paddingBottom: theme.spacing.sm,
          }}
        >
          <Text style={[theme.typography.sectionTitle, { color: theme.colors.ink.muted }]}>
            Tools & data
          </Text>
        </View>
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderBottomWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
          }}
        >
          {sections.map((section, idx) => (
            <Pressable
              key={section.id}
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => router.push(section.route as never)}
              style={[
                styles.row,
                {
                  minHeight: 60,
                  paddingHorizontal: theme.spacing.lg,
                  paddingVertical: theme.spacing.md,
                  borderBottomWidth: idx === sections.length - 1 ? 0 : theme.touch.hairline,
                  borderBottomColor: theme.colors.border.hairline,
                },
              ]}
            >
              <View style={styles.rowText}>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  {section.title}
                </Text>
                {section.subtitle ? (
                  <Text
                    style={[
                      theme.typography.meta,
                      { color: theme.colors.ink.muted, marginTop: theme.spacing.xs },
                    ]}
                  >
                    {section.subtitle}
                  </Text>
                ) : null}
              </View>
              <MaterialIcons name="chevron-right" size={22} color={theme.colors.ink.muted} />
            </Pressable>
          ))}
        </View>

        <View
          style={{
            paddingHorizontal: theme.spacing.lg,
            paddingTop: theme.spacing.xl,
            paddingBottom: theme.spacing.sm,
          }}
        >
          <Text style={[theme.typography.sectionTitle, { color: theme.colors.ink.muted }]}>
            Capture & notifications
          </Text>
        </View>
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderBottomWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
          }}
        >
          <View
            style={[
              styles.row,
              {
                minHeight: 60,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Stay open after save
              </Text>
              <Text
                style={[
                  theme.typography.meta,
                  { color: theme.colors.ink.muted, marginTop: theme.spacing.xs },
                ]}
              >
                Keep Capture open for back-to-back entries
              </Text>
            </View>
            <Switch
              value={stayOpenAfterSave}
              onValueChange={handleToggleStayOpen}
              trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
              thumbColor={theme.colors.bg.surface}
            />
          </View>

          <View
            style={[
              styles.row,
              {
                minHeight: 60,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                App lock
              </Text>
              <Text
                style={[
                  theme.typography.meta,
                  {
                    color: lockMessage ? theme.colors.money.danger : theme.colors.ink.muted,
                    marginTop: theme.spacing.xs,
                  },
                ]}
              >
                {lockMessage ?? 'Lock Ledger, Budgets, and Accounts; Capture stays open'}
              </Text>
            </View>
            <Switch
              value={appLockEnabled}
              onValueChange={handleToggleAppLock}
              trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
              thumbColor={theme.colors.bg.surface}
            />
          </View>

          <View
            style={[
              styles.row,
              {
                minHeight: 60,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Show budget in notification
              </Text>
              <Text
                style={[
                  theme.typography.meta,
                  { color: theme.colors.ink.muted, marginTop: theme.spacing.xs },
                ]}
              >
                Display the most at-risk monthly budget line in the shade
              </Text>
            </View>
            <Switch
              value={showBudgetInNotif}
              onValueChange={handleToggleShowBudget}
              trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
              thumbColor={theme.colors.bg.surface}
            />
          </View>

          <View
            style={[
              styles.row,
              {
                minHeight: 60,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Show notification on lock screen
              </Text>
              <Text
                style={[
                  theme.typography.meta,
                  { color: theme.colors.ink.muted, marginTop: theme.spacing.xs },
                ]}
              >
                Reveal today and month totals when the device is locked
              </Text>
            </View>
            <Switch
              value={lockscreenNotif}
              onValueChange={handleToggleLockscreenNotif}
              trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
              thumbColor={theme.colors.bg.surface}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => {
              eventBus
                .emit('notification.refreshRequested', { reason: 'more' })
                .catch((err: unknown) => {
                  setErrorMessage(recordDiagnostic('more.repostNotification', err));
                });
            }}
            style={[
              styles.row,
              {
                minHeight: theme.touch.minTarget,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
              },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Re-post quick notification
              </Text>
              <Text
                style={[
                  theme.typography.meta,
                  { color: theme.colors.ink.muted, marginTop: theme.spacing.xs },
                ]}
              >
                Restore or update the ongoing shade summary
              </Text>
            </View>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Post
            </Text>
          </Pressable>
        </View>

        <View
          style={{
            paddingHorizontal: theme.spacing.lg,
            paddingTop: theme.spacing.xl,
            paddingBottom: theme.spacing.sm,
          }}
        >
          <Text style={[theme.typography.sectionTitle, { color: theme.colors.ink.muted }]}>
            Preferences
          </Text>
        </View>
        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderBottomWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
          }}
        >
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => setCurrencySheetOpen(true)}
            style={[
              styles.row,
              {
                minHeight: 60,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              },
            ]}
          >
            <View style={styles.rowText}>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Currency & number format
              </Text>
              <Text
                style={[
                  theme.typography.meta,
                  { color: theme.colors.ink.muted, marginTop: theme.spacing.xs },
                ]}
              >
                {`${currency.code} · ${currency.symbol.trim()} · ${currency.grouping === 'indian' ? 'Indian grouping' : 'Standard grouping'}`}
              </Text>
            </View>
            <MaterialIcons name="chevron-right" size={22} color={theme.colors.ink.muted} />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => router.push('/capture?from=ledger')}
            style={[
              styles.row,
              {
                minHeight: theme.touch.minTarget,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
              },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              Open Capture
            </Text>
            <MaterialIcons name="chevron-right" size={22} color={theme.colors.ink.muted} />
          </Pressable>
        </View>

        <View
          style={{
            paddingHorizontal: theme.spacing.lg,
            paddingTop: theme.spacing.xl,
            paddingBottom: theme.spacing.md,
            gap: theme.spacing.sm,
          }}
        >
          <Text style={[theme.typography.sectionTitle, { color: theme.colors.ink.muted }]}>
            Appearance
          </Text>
          <SegmentedControl
            options={THEME_OPTIONS}
            value={themePreference}
            onChange={handleThemeChange}
          />
        </View>

        <View
          style={{
            paddingHorizontal: theme.spacing.lg,
            paddingTop: theme.spacing.md,
            gap: theme.spacing.xs,
          }}
        >
          {errorMessage ? (
            <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
              {errorMessage}
            </Text>
          ) : null}
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
            Ledger · v0.1.0
          </Text>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            Local-first SQLite ledger. Zero accounts, zero analytics, zero network calls.
          </Text>
        </View>
      </ScrollView>

      <CurrencyPickerSheet
        visible={currencySheetOpen}
        value={currency}
        onSelect={handleCurrencyChange}
        onClose={() => setCurrencySheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  rowText: {
    flex: 1,
  },
});
