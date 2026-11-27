import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  BottomSheetModal,
  PickerSheet,
  SheetHeader,
  useAppTheme,
  type PickerOption,
} from '@/core';
import type { CsvColumnMapping } from '../../csv';

type ColumnFieldKey =
  | 'dateColumn'
  | 'descriptionColumn'
  | 'debitColumn'
  | 'creditColumn'
  | 'amountColumn';

interface CsvColumnMapSheetProps {
  visible: boolean;
  headers: readonly string[];
  mapping: CsvColumnMapping;
  onChange: (next: CsvColumnMapping) => void;
  onClose: () => void;
}

const FIELD_DEFS: ReadonlyArray<{ key: ColumnFieldKey; label: string; required: boolean }> = [
  { key: 'dateColumn', label: 'Date column', required: true },
  { key: 'descriptionColumn', label: 'Description / memo', required: true },
  { key: 'debitColumn', label: 'Debit / expense column', required: false },
  { key: 'creditColumn', label: 'Credit / income column', required: false },
  { key: 'amountColumn', label: 'Single amount (+/-) column', required: false },
];

/**
 * Bottom sheet for inspecting and overriding inferred CSV column mappings.
 */
export function CsvColumnMapSheet({
  visible,
  headers,
  mapping,
  onChange,
  onClose,
}: CsvColumnMapSheetProps) {
  const theme = useAppTheme();
  const [pickingField, setPickingField] = useState<ColumnFieldKey | null>(null);

  const columnOptions: PickerOption[] = useMemo(() => {
    const base = headers.map((label, idx) => ({
      id: String(idx),
      label: `Col ${idx + 1}: ${label || '(empty)'}`,
    }));
    const activeDef = FIELD_DEFS.find((d) => d.key === pickingField);
    if (activeDef && !activeDef.required) {
      return [{ id: '__none__', label: 'Not used' }, ...base];
    }
    return base;
  }, [headers, pickingField]);

  const formatColLabel = (colIdx: number | null) => {
    if (colIdx === null || colIdx < 0 || colIdx >= headers.length) {
      return 'Not used';
    }
    return headers[colIdx] || `Column ${colIdx + 1}`;
  };

  return (
    <>
      <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="75%">
        <View style={styles.wrapper}>
          <SheetHeader title="CSV columns" onClose={onClose} />

          <ScrollView style={styles.scroll}>
            {FIELD_DEFS.map((field, idx) => {
              const value = mapping[field.key];
              const isLast = idx === FIELD_DEFS.length - 1;
              return (
                <Pressable
                  key={field.key}
                  accessibilityRole="button"
                  android_ripple={{ color: theme.colors.ripple }}
                  onPress={() => setPickingField(field.key)}
                  style={[
                    styles.row,
                    {
                      minHeight: theme.touch.minTarget,
                      paddingHorizontal: theme.spacing.lg,
                      borderBottomWidth: isLast ? 0 : theme.touch.hairline,
                      borderBottomColor: theme.colors.border.hairline,
                    },
                  ]}
                >
                  <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                    {field.label}
                  </Text>
                  <View style={[styles.rowRight, { gap: theme.spacing.xs }]}>
                    <Text
                      numberOfLines={1}
                      style={[theme.typography.bodyMedium, { color: theme.colors.accentInk, maxWidth: 160 }]}
                    >
                      {formatColLabel(value)}
                    </Text>
                    <MaterialIcons name="chevron-right" size={20} color={theme.colors.ink.muted} />
                  </View>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </BottomSheetModal>

      <PickerSheet
        visible={pickingField !== null}
        title={FIELD_DEFS.find((d) => d.key === pickingField)?.label ?? 'Select column'}
        options={columnOptions}
        selectedId={
          pickingField && mapping[pickingField] !== null
            ? String(mapping[pickingField])
            : '__none__'
        }
        onSelect={(id) => {
          if (!pickingField) {
            return;
          }
          const resolved = id === '__none__' ? null : Number.parseInt(id, 10);
          onChange({
            ...mapping,
            [pickingField]:
              pickingField === 'dateColumn' || pickingField === 'descriptionColumn'
                ? (resolved ?? 0)
                : resolved,
          });
          setPickingField(null);
        }}
        onClose={() => setPickingField(null)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexShrink: 1,
  },
  scroll: {
    flexShrink: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
