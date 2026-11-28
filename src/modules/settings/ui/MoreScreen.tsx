import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ScreenHeader,
  SegmentedControl,
  moduleRegistry,
  useAppTheme,
  type ThemePreference,
} from '@/core';
import { useMoreController } from '../hooks/useMoreController';
import { CurrencyPickerSheet } from './CurrencyPickerSheet';
import { MoreCaptureSection } from './components/MoreCaptureSection';

const THEME_OPTIONS: ReadonlyArray<{ value: ThemePreference; label: string }> = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

export function MoreScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const ctrl = useMoreController();
  const sections = moduleRegistry.getSettingsSections();

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <ScreenHeader title="More" />

      <ScrollView contentContainerStyle={{ paddingBottom: theme.spacing.xxl }}>
        {ctrl.errorMessage ? (
          <View
            style={{
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.sm,
              backgroundColor: theme.colors.bg.surface,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.money.danger,
            }}
          >
            <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
              {ctrl.errorMessage}
            </Text>
          </View>
        ) : null}

        {ctrl.statusMessage ? (
          <View
            style={{
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.sm,
              backgroundColor: theme.colors.bg.subtle,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
            }}
          >
            <Text style={[theme.typography.meta, { color: theme.colors.ink.primary }]}>
              {ctrl.statusMessage}
            </Text>
          </View>
        ) : null}

        <View style={{ marginTop: theme.spacing.lg }}>
          <Text
            style={[
              theme.typography.sectionTitle,
              {
                color: theme.colors.ink.muted,
                paddingHorizontal: theme.spacing.lg,
                paddingBottom: theme.spacing.sm,
              },
            ]}
          >
            Tools & data
          </Text>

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
                  styles.navRow,
                  {
                    minHeight: 56,
                    paddingHorizontal: theme.spacing.lg,
                    borderBottomWidth: idx === sections.length - 1 ? 0 : theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                  },
                ]}
              >
                <View style={styles.navText}>
                  <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                    {section.title}
                  </Text>
                  {section.subtitle ? (
                    <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                      {section.subtitle}
                    </Text>
                  ) : null}
                </View>
                <MaterialIcons name="chevron-right" size={20} color={theme.colors.ink.muted} />
              </Pressable>
            ))}
          </View>
        </View>

        <MoreCaptureSection
          stayOpen={ctrl.stayOpen}
          appLock={ctrl.appLock}
          showBudget={ctrl.showBudget}
          lockscreenVisible={ctrl.lockscreenVisible}
          onToggleStayOpen={(v) => void ctrl.toggleStayOpen(v)}
          onToggleAppLock={(v) => void ctrl.toggleAppLock(v)}
          onToggleShowBudget={(v) => void ctrl.toggleShowBudget(v)}
          onToggleLockscreen={(v) => void ctrl.toggleLockscreen(v)}
          onRepostNotification={() => void ctrl.handleRepostNotification()}
        />

        <View style={{ marginTop: theme.spacing.lg }}>
          <Text
            style={[
              theme.typography.sectionTitle,
              {
                color: theme.colors.ink.muted,
                paddingHorizontal: theme.spacing.lg,
                paddingBottom: theme.spacing.sm,
              },
            ]}
          >
            Preferences
          </Text>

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
              onPress={() => ctrl.setCurrencySheetOpen(true)}
              style={[
                styles.navRow,
                {
                  minHeight: 56,
                  paddingHorizontal: theme.spacing.lg,
                  borderBottomWidth: theme.touch.hairline,
                  borderBottomColor: theme.colors.border.hairline,
                },
              ]}
            >
              <View style={styles.navText}>
                <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                  Currency & number format
                </Text>
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                  {`${ctrl.currency.code} (${ctrl.currency.symbol.trim()}) · ${
                    ctrl.currency.grouping === 'indian' ? 'Indian grouping' : 'Standard grouping'
                  }`}
                </Text>
              </View>
              <MaterialIcons name="chevron-right" size={20} color={theme.colors.ink.muted} />
            </Pressable>

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => router.push('/capture')}
              style={[
                styles.navRow,
                {
                  minHeight: 56,
                  paddingHorizontal: theme.spacing.lg,
                  borderBottomWidth: theme.touch.hairline,
                  borderBottomColor: theme.colors.border.hairline,
                },
              ]}
            >
              <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                Open Capture pad
              </Text>
              <MaterialIcons name="chevron-right" size={20} color={theme.colors.ink.muted} />
            </Pressable>

            <View
              style={{
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.md,
                gap: theme.spacing.sm,
              }}
            >
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                Appearance
              </Text>
              <SegmentedControl
                options={THEME_OPTIONS}
                value={ctrl.preference}
                onChange={(next) => void ctrl.changeTheme(next)}
              />
            </View>
          </View>
        </View>
      </ScrollView>

      <CurrencyPickerSheet
        visible={ctrl.currencySheetOpen}
        value={ctrl.currency}
        onSelect={(next) => void ctrl.changeCurrency(next)}
        onClose={() => ctrl.setCurrencySheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navText: {
    flex: 1,
    gap: 2,
  },
});
