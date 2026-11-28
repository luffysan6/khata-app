import { useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader, formatDayHeader, formatTime, useAppTheme } from '@/core';
import { useExportImportController } from '../hooks/useExportImportController';
import { BackupDryRunSheet } from './sheets/BackupDryRunSheet';

export function ExportImportScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  const ctrl = useExportImportController();

  const actionRows = [
    {
      title: 'Export JSON backup',
      subtitle: 'Database rows only without receipt photos',
      actionLabel: 'Share',
      onPress: ctrl.handleExportJson,
    },
    {
      title: 'Export CSV spreadsheet',
      subtitle: 'All active transactions for Excel or Sheets',
      actionLabel: 'Share',
      onPress: ctrl.handleExportCsv,
    },
    {
      title: 'Restore from JSON or ZIP',
      subtitle: 'Validates schema, references, and previews counts before writing',
      actionLabel: 'Choose',
      onPress: ctrl.handlePickImport,
    },
    {
      title: 'Clean unused receipt files',
      subtitle: 'Remove orphaned attachments not linked to active or trashed entries',
      actionLabel: 'Clean',
      onPress: ctrl.handleCleanupAttachments,
    },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <ScreenHeader title="Export & backup" onBack={() => router.back()} />

      <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.lg }}>
        <View
          style={{
            padding: theme.spacing.md,
            backgroundColor: theme.colors.bg.surface,
            borderRadius: theme.radius.compact,
            borderWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
            gap: theme.spacing.xs,
          }}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
            {ctrl.lastExportedAt
              ? `Last backup: ${formatDayHeader(ctrl.lastExportedAt)} · ${formatTime(ctrl.lastExportedAt)}`
              : 'No backup exported yet'}
          </Text>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
            No cloud sync is enabled. Export a monthly archive so losing this phone does not lose
            your ledger or receipts.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.rippleOnAccent }}
          onPress={() => void ctrl.handleExportZip()}
          disabled={ctrl.busy}
          style={[
            styles.primaryBtn,
            {
              minHeight: 52,
              borderRadius: theme.radius.control,
              backgroundColor: theme.colors.accent,
              opacity: ctrl.busy ? 0.7 : 1,
            },
          ]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
            Export full archive (.zip)
          </Text>
        </Pressable>

        <View
          style={{
            backgroundColor: theme.colors.bg.surface,
            borderTopWidth: theme.touch.hairline,
            borderBottomWidth: theme.touch.hairline,
            borderColor: theme.colors.border.hairline,
          }}
        >
          {actionRows.map((item, idx, arr) => (
            <Pressable
              key={item.title}
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => void item.onPress()}
              disabled={ctrl.busy}
              style={[
                styles.actionRow,
                {
                  minHeight: 60,
                  paddingHorizontal: theme.spacing.md,
                  borderBottomWidth: idx === arr.length - 1 ? 0 : theme.touch.hairline,
                  borderBottomColor: theme.colors.border.hairline,
                },
              ]}
            >
              <View style={styles.rowText}>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  {item.title}
                </Text>
                <Text
                  style={[
                    theme.typography.meta,
                    { color: theme.colors.ink.muted, marginTop: theme.spacing.xs },
                  ]}
                >
                  {item.subtitle}
                </Text>
              </View>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                {item.actionLabel}
              </Text>
            </Pressable>
          ))}
        </View>

        {ctrl.statusMessage ? (
          <Text style={[theme.typography.meta, { color: theme.colors.money.income }]}>
            {ctrl.statusMessage}
          </Text>
        ) : null}
        {ctrl.errorMessage ? (
          <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
            {ctrl.errorMessage}
          </Text>
        ) : null}
      </ScrollView>

      <BackupDryRunSheet
        summary={ctrl.dryRunSummary}
        busy={ctrl.busy}
        onClose={ctrl.clearDryRun}
        onConfirm={() => void ctrl.handleCommitRestore()}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  primaryBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowText: {
    flex: 1,
  },
});
