import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { SegmentedControl, useAppTheme } from '@/core';
import type { ImporterMode } from '../../hooks/useImporterController';

interface ImporterSourcePanelProps {
  mode: ImporterMode;
  accountName: string;
  rawText: string;
  csvName: string | null;
  hasCsvHeaders: boolean;
  candidateCount: number;
  selectedCount: number;
  duplicateCount: number;
  busy: boolean;
  statusMessage: string | null;
  errorMessage: string | null;
  onChangeMode: (next: ImporterMode) => void;
  onOpenAccountPicker: () => void;
  onChangeRawText: (text: string) => void;
  onParsePaste: () => void;
  onPickCsv: () => void;
  onOpenColumns: () => void;
}

const MODE_OPTIONS: ReadonlyArray<{ value: ImporterMode; label: string }> = [
  { value: 'paste', label: 'Paste text / SMS' },
  { value: 'csv', label: 'CSV statement' },
];

export function ImporterSourcePanel({
  mode,
  accountName,
  rawText,
  csvName,
  hasCsvHeaders,
  candidateCount,
  selectedCount,
  duplicateCount,
  busy,
  statusMessage,
  errorMessage,
  onChangeMode,
  onOpenAccountPicker,
  onChangeRawText,
  onParsePaste,
  onPickCsv,
  onOpenColumns,
}: ImporterSourcePanelProps) {
  const theme = useAppTheme();

  return (
    <View
      style={{
        padding: theme.spacing.lg,
        gap: theme.spacing.md,
        backgroundColor: theme.colors.bg.surface,
        borderBottomWidth: theme.touch.hairline,
        borderBottomColor: theme.colors.border.hairline,
      }}
    >
      <SegmentedControl options={MODE_OPTIONS} value={mode} onChange={onChangeMode} />

      <Pressable
        accessibilityRole="button"
        android_ripple={{ color: theme.colors.ripple }}
        onPress={onOpenAccountPicker}
        style={[
          styles.row,
          {
            minHeight: theme.touch.minTarget,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
          Target account
        </Text>
        <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
          {accountName || 'Select'}
        </Text>
      </Pressable>

      {mode === 'paste' ? (
        <View style={{ gap: theme.spacing.sm }}>
          <TextInput
            value={rawText}
            onChangeText={onChangeRawText}
            placeholder="Paste bank SMS alerts or multi-line expense text..."
            placeholderTextColor={theme.colors.ink.muted}
            multiline
            textAlignVertical="top"
            style={[
              styles.textArea,
              theme.typography.body,
              {
                color: theme.colors.ink.primary,
                backgroundColor: theme.colors.bg.subtle,
                borderColor: theme.colors.border.hairline,
                borderWidth: theme.touch.hairline,
                borderRadius: theme.radius.compact,
                padding: theme.spacing.md,
              },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.rippleOnAccent }}
            disabled={busy || !rawText.trim()}
            onPress={onParsePaste}
            style={[
              styles.primaryBtn,
              {
                minHeight: theme.touch.minTarget,
                borderRadius: theme.radius.control,
                backgroundColor: theme.colors.accent,
                opacity: busy || !rawText.trim() ? 0.55 : 1,
              },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
              Preview entries
            </Text>
          </Pressable>
        </View>
      ) : (
        <View style={[styles.csvActions, { gap: theme.spacing.sm }]}>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.rippleOnAccent }}
            disabled={busy}
            onPress={onPickCsv}
            style={[
              styles.primaryBtn,
              {
                flex: 1,
                minHeight: theme.touch.minTarget,
                borderRadius: theme.radius.control,
                backgroundColor: theme.colors.accent,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}
            >
              {csvName ?? 'Choose CSV file'}
            </Text>
          </Pressable>

          {hasCsvHeaders ? (
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={onOpenColumns}
              style={[
                styles.secondaryBtn,
                {
                  minHeight: theme.touch.minTarget,
                  paddingHorizontal: theme.spacing.md,
                  borderRadius: theme.radius.control,
                  borderWidth: theme.touch.hairline,
                  borderColor: theme.colors.border.hairline,
                },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                Columns
              </Text>
            </Pressable>
          ) : null}
        </View>
      )}

      {errorMessage ? (
        <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
          {errorMessage}
        </Text>
      ) : null}

      {statusMessage ? (
        <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
          {statusMessage}
        </Text>
      ) : null}

      {candidateCount > 0 ? (
        <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
          {`${selectedCount} selected of ${candidateCount}${duplicateCount > 0 ? ` · ${duplicateCount} likely duplicates skipped` : ''}`}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textArea: {
    minHeight: 112,
  },
  csvActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  primaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
