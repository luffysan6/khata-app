import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  BottomSheetModal,
  CURRENCY_PRESETS,
  SegmentedControl,
  SheetHeader,
  formatMoney,
  useAppTheme,
  type CurrencyConfig,
  type NumberGrouping,
} from '@/core';

interface CurrencyPickerSheetProps {
  visible: boolean;
  value: CurrencyConfig;
  onSelect: (next: CurrencyConfig) => void;
  onClose: () => void;
}

const GROUPING_OPTIONS: ReadonlyArray<{ value: NumberGrouping; label: string }> = [
  { value: 'indian', label: 'Indian (1,25,000)' },
  { value: 'standard', label: 'Standard (125,000)' },
];

/**
 * Pure bottom sheet allowing users to pick currency symbol/decimals and number grouping format.
 */
export function CurrencyPickerSheet({
  visible,
  value,
  onSelect,
  onClose,
}: CurrencyPickerSheetProps) {
  const theme = useAppTheme();

  return (
    <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="85%">
      <View style={styles.wrapper}>
        <SheetHeader title="Currency & format" onClose={onClose} />

        <View
          style={{
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
            gap: theme.spacing.sm,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          }}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            Number grouping
          </Text>
          <SegmentedControl
            options={GROUPING_OPTIONS}
            value={value.grouping}
            onChange={(grouping) => {
              onSelect({ ...value, grouping });
            }}
          />
        </View>

        <ScrollView style={styles.list}>
          {CURRENCY_PRESETS.map((preset) => {
            const selected = preset.code === value.code;
            const sample = formatMoney(preset.minorDecimals === 0 ? 124500 : 12450050, {
              currencySymbol: preset.symbol,
              minorDecimals: preset.minorDecimals,
              grouping: selected ? value.grouping : preset.grouping,
            });
            return (
              <Pressable
                key={preset.code}
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => {
                  onSelect({
                    ...preset,
                    grouping:
                      preset.code === value.code ? value.grouping : preset.grouping,
                  });
                  onClose();
                }}
                style={[
                  styles.row,
                  {
                    minHeight: 56,
                    paddingHorizontal: theme.spacing.lg,
                    borderBottomWidth: theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                    backgroundColor: selected ? theme.colors.bg.subtle : theme.colors.bg.surface,
                  },
                ]}
              >
                <View style={styles.left}>
                  <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                    {`${preset.code} · ${preset.symbol.trim()}`}
                  </Text>
                  <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                    {preset.minorDecimals === 0 ? 'Whole units only' : '2 decimals'}
                  </Text>
                </View>

                <Text
                  style={[
                    theme.typography.body,
                    theme.typography.amountTabular,
                    { color: theme.colors.ink.secondary, marginRight: theme.spacing.sm },
                  ]}
                >
                  {sample}
                </Text>

                {selected ? (
                  <MaterialIcons name="check" size={20} color={theme.colors.accentInk} />
                ) : (
                  <View style={styles.checkSpacer} />
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexShrink: 1,
  },
  list: {
    flexShrink: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  left: {
    flex: 1,
    gap: 4,
  },
  checkSpacer: {
    width: 20,
  },
});
