import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import {
  BottomSheetModal,
  PickerSheet,
  SheetHeader,
  useAppTheme,
  type PickerOption,
} from '@/core';
import type { CategoryRow } from '@/modules/categories';
import type { BudgetProgressItem } from '../../progress';

interface BudgetFormSheetProps {
  visible: boolean;
  editingItem: BudgetProgressItem | null;
  categories: readonly CategoryRow[];
  categoryId: string;
  amountText: string;
  rollover: boolean;
  saving: boolean;
  formError: string | null;
  onChangeCategoryId: (id: string) => void;
  onChangeAmountText: (text: string) => void;
  onChangeRollover: (value: boolean) => void;
  onSave: () => void;
  onDelete: () => void;
  onClose: () => void;
}

export function BudgetFormSheet({
  visible,
  editingItem,
  categories,
  categoryId,
  amountText,
  rollover,
  saving,
  formError,
  onChangeCategoryId,
  onChangeAmountText,
  onChangeRollover,
  onSave,
  onDelete,
  onClose,
}: BudgetFormSheetProps) {
  const theme = useAppTheme();
  const [catPickerOpen, setCatPickerOpen] = useState(false);

  const selectedCat = categories.find((c) => c.id === categoryId);
  const categoryOptions: PickerOption[] = useMemo(
    () => categories.map((c) => ({ id: c.id, label: c.name, dotColor: c.color })),
    [categories]
  );

  return (
    <>
      <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="75%">
        <SheetHeader
          title={editingItem ? 'Edit budget' : 'New monthly budget'}
          onClose={onClose}
          closeLabel="Close"
        />

        <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            disabled={editingItem !== null}
            onPress={() => setCatPickerOpen(true)}
            style={[
              styles.row,
              {
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
                opacity: editingItem ? 0.65 : 1,
              },
            ]}
          >
            <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
              Category
            </Text>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              {selectedCat?.name ?? 'Select category'}
            </Text>
          </Pressable>

          <TextInput
            value={amountText}
            onChangeText={onChangeAmountText}
            placeholder="Monthly limit"
            placeholderTextColor={theme.colors.ink.muted}
            keyboardType="decimal-pad"
            style={[
              styles.input,
              theme.typography.body,
              {
                color: theme.colors.ink.primary,
                backgroundColor: theme.colors.bg.subtle,
                borderColor: theme.colors.border.hairline,
                borderWidth: theme.touch.hairline,
                borderRadius: theme.radius.compact,
                paddingHorizontal: theme.spacing.md,
              },
            ]}
          />

          <View style={styles.row}>
            <View style={{ flex: 1, paddingRight: theme.spacing.md }}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                Carry over unused balance
              </Text>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                Rolls net surplus or overspend into the next month
              </Text>
            </View>
            <Switch
              value={rollover}
              onValueChange={onChangeRollover}
              trackColor={{ false: theme.colors.border.hairline, true: theme.colors.accent }}
              thumbColor={theme.colors.bg.surface}
            />
          </View>

          {formError ? (
            <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
              {formError}
            </Text>
          ) : null}

          <View style={[styles.actions, { gap: theme.spacing.md, marginTop: theme.spacing.xs }]}>
            {editingItem ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={onDelete}
                disabled={saving}
                style={[
                  styles.deleteBtn,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.lg,
                    borderRadius: theme.radius.control,
                    borderWidth: theme.touch.hairline,
                    borderColor: theme.colors.money.danger,
                  },
                ]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
                  Delete
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.rippleOnAccent }}
              onPress={onSave}
              disabled={saving}
              style={[
                styles.saveBtn,
                {
                  flex: 1,
                  minHeight: theme.touch.minTarget,
                  borderRadius: theme.radius.control,
                  backgroundColor: theme.colors.accent,
                  opacity: saving ? 0.6 : 1,
                },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
                {saving ? 'Saving...' : 'Save budget'}
              </Text>
            </Pressable>
          </View>
        </View>
      </BottomSheetModal>

      <PickerSheet
        visible={catPickerOpen}
        title="Expense category"
        options={categoryOptions}
        selectedId={categoryId}
        onSelect={(id) => {
          onChangeCategoryId(id);
          setCatPickerOpen(false);
        }}
        onClose={() => setCatPickerOpen(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  input: {
    height: 48,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deleteBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
