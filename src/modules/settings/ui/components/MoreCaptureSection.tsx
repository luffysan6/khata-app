import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { useAppTheme } from '@/core';

interface MoreCaptureSectionProps {
  stayOpen: boolean;
  appLock: boolean;
  showBudget: boolean;
  lockscreenVisible: boolean;
  onToggleStayOpen: (next: boolean) => void;
  onToggleAppLock: (next: boolean) => void;
  onToggleShowBudget: (next: boolean) => void;
  onToggleLockscreen: (next: boolean) => void;
  onRepostNotification: () => void;
}

export function MoreCaptureSection({
  stayOpen,
  appLock,
  showBudget,
  lockscreenVisible,
  onToggleStayOpen,
  onToggleAppLock,
  onToggleShowBudget,
  onToggleLockscreen,
  onRepostNotification,
}: MoreCaptureSectionProps) {
  const theme = useAppTheme();

  const toggleRows: ReadonlyArray<{
    key: string;
    label: string;
    sublabel: string;
    value: boolean;
    onChange: (next: boolean) => void;
  }> = [
    {
      key: 'stayOpen',
      label: 'Stay open after save',
      sublabel: 'Reset capture pad instead of closing app after saving',
      value: stayOpen,
      onChange: onToggleStayOpen,
    },
    {
      key: 'appLock',
      label: 'App lock',
      sublabel: 'Require biometric or device PIN when opening Ledger',
      value: appLock,
      onChange: onToggleAppLock,
    },
    {
      key: 'showBudget',
      label: 'Show budget in notification',
      sublabel: 'Include top at-risk monthly budget line in quick notification',
      value: showBudget,
      onChange: onToggleShowBudget,
    },
    {
      key: 'lockscreen',
      label: 'Show notification on lock screen',
      sublabel: 'Keep quick notification visible while phone is locked',
      value: lockscreenVisible,
      onChange: onToggleLockscreen,
    },
  ];

  return (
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
        Capture & notifications
      </Text>

      <View
        style={{
          backgroundColor: theme.colors.bg.surface,
          borderTopWidth: theme.touch.hairline,
          borderBottomWidth: theme.touch.hairline,
          borderColor: theme.colors.border.hairline,
        }}
      >
        {toggleRows.map((item) => (
          <View
            key={item.key}
            style={[
              styles.row,
              {
                minHeight: 56,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.sm,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
                gap: theme.spacing.md,
              },
            ]}
          >
            <View style={styles.textCol}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                {item.label}
              </Text>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                {item.sublabel}
              </Text>
            </View>
            <Switch
              value={item.value}
              onValueChange={item.onChange}
              trackColor={{ false: theme.colors.border.hairline, true: theme.colors.accent }}
              thumbColor={theme.colors.bg.surface}
            />
          </View>
        ))}

        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={onRepostNotification}
          style={[
            styles.row,
            {
              minHeight: 56,
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.sm,
              gap: theme.spacing.md,
            },
          ]}
        >
          <View style={styles.textCol}>
            <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
              Re-post quick notification
            </Text>
            <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
              Restore persistent notification if Android dismissed it
            </Text>
          </View>
          <MaterialIcons name="notifications-active" size={20} color={theme.colors.ink.muted} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
});
