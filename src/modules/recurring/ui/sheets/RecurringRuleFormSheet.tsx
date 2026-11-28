import { format } from 'date-fns';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import {
  BottomSheetModal,
  DatePickerSheet,
  PickerSheet,
  SegmentedControl,
  SheetHeader,
  useAppTheme,
  type PickerOption,
} from '@/core';
import type { AccountRow } from '@/modules/accounts';
import type { CategoryRow } from '@/modules/categories';
import type { TransactionType } from '@/modules/transactions';
import type { RecurringFormState, RecurringPickerKind } from '../../hooks/useRecurringController';
import type { RecurringInterval, RecurringMode } from '../../schema';

interface RecurringRuleFormSheetProps {
  visible: boolean;
  form: RecurringFormState;
  accounts: readonly AccountRow[];
  categories: readonly CategoryRow[];
  pickerKind: RecurringPickerKind;
  datePickerVisible: boolean;
  saving: boolean;
  formError: string | null;
  onChangeForm: (updater: (prev: RecurringFormState) => RecurringFormState) => void;
  onChangeType: (nextType: TransactionType) => void;
  onChangePickerKind: (kind: RecurringPickerKind) => void;
  onChangeDatePickerVisible: (open: boolean) => void;
  onSave: () => void;
  onDelete: () => void;
  onClose: () => void;
}

const TYPE_OPTIONS: ReadonlyArray<{ value: TransactionType; label: string }> = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

const INTERVAL_OPTIONS: ReadonlyArray<{ value: RecurringInterval; label: string }> = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

const MODE_OPTIONS: ReadonlyArray<{ value: RecurringMode; label: string }> = [
  { value: 'auto_post', label: 'Auto-post' },
  { value: 'remind_only', label: 'Remind' },
];

export function RecurringRuleFormSheet({
  visible,
  form,
  accounts,
  categories,
  pickerKind,
  datePickerVisible,
  saving,
  formError,
  onChangeForm,
  onChangeType,
  onChangePickerKind,
  onChangeDatePickerVisible,
  onSave,
  onDelete,
  onClose,
}: RecurringRuleFormSheetProps) {
  const theme = useAppTheme();

  const selectedAccount = accounts.find((a) => a.id === form.accountId);
  const selectedToAccount = accounts.find((a) => a.id === form.toAccountId);
  const selectedCategory = categories.find((c) => c.id === form.categoryId);

  const pickerOptions: PickerOption[] = useMemo(() => {
    if (pickerKind === 'account') {
      return accounts.map((a) => ({ id: a.id, label: a.name, meta: a.type.toUpperCase() }));
    }
    if (pickerKind === 'toAccount') {
      return accounts
        .filter((a) => a.id !== form.accountId)
        .map((a) => ({ id: a.id, label: a.name, meta: a.type.toUpperCase() }));
    }
    if (pickerKind === 'category') {
      const kind = form.type === 'income' ? 'income' : 'expense';
      return categories
        .filter((c) => c.kind === kind)
        .map((c) => ({ id: c.id, label: c.name, dotColor: c.color }));
    }
    return [];
  }, [accounts, categories, form.accountId, form.type, pickerKind]);

  return (
    <>
      <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="88%">
        <SheetHeader
          title={form.editingId ? 'Edit recurring rule' : 'New recurring rule'}
          onClose={onClose}
          closeLabel="Close"
        />

        <ScrollView contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
          <SegmentedControl options={TYPE_OPTIONS} value={form.type} onChange={onChangeType} />

          <TextInput
            value={form.amountText}
            onChangeText={(text) => onChangeForm((p) => ({ ...p, amountText: text }))}
            placeholder="Amount"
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

          <TextInput
            value={form.note}
            onChangeText={(text) => onChangeForm((p) => ({ ...p, note: text }))}
            placeholder="Note (e.g. Rent, SIP, Gym)"
            placeholderTextColor={theme.colors.ink.muted}
            maxLength={200}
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

          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => onChangePickerKind('account')}
            style={[
              styles.selector,
              {
                borderColor: theme.colors.border.hairline,
                borderBottomWidth: theme.touch.hairline,
              },
            ]}
          >
            <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
              {form.type === 'transfer' ? 'From account' : 'Account'}
            </Text>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              {selectedAccount?.name ?? 'Select'}
            </Text>
          </Pressable>

          {form.type === 'transfer' ? (
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => onChangePickerKind('toAccount')}
              style={[
                styles.selector,
                {
                  borderColor: theme.colors.border.hairline,
                  borderBottomWidth: theme.touch.hairline,
                },
              ]}
            >
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                To account
              </Text>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                {selectedToAccount?.name ?? 'Select'}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => onChangePickerKind('category')}
              style={[
                styles.selector,
                {
                  borderColor: theme.colors.border.hairline,
                  borderBottomWidth: theme.touch.hairline,
                },
              ]}
            >
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                Category
              </Text>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                {selectedCategory?.name ?? 'Uncategorized'}
              </Text>
            </Pressable>
          )}

          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => onChangeDatePickerVisible(true)}
            style={[
              styles.selector,
              {
                borderColor: theme.colors.border.hairline,
                borderBottomWidth: theme.touch.hairline,
              },
            ]}
          >
            <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
              Next due date
            </Text>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              {format(new Date(form.nextDue), 'd MMM yyyy')}
            </Text>
          </Pressable>

          <SegmentedControl
            options={INTERVAL_OPTIONS}
            value={form.interval}
            onChange={(interval) => onChangeForm((p) => ({ ...p, interval }))}
          />
          <SegmentedControl
            options={MODE_OPTIONS}
            value={form.mode}
            onChange={(mode) => onChangeForm((p) => ({ ...p, mode }))}
          />

          <View style={styles.selector}>
            <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
              Rule active
            </Text>
            <Switch
              value={form.active}
              onValueChange={(active) => onChangeForm((p) => ({ ...p, active }))}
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
            {form.editingId ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={onDelete}
                disabled={saving}
                style={[
                  styles.secondaryBtn,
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
                {saving ? 'Saving...' : 'Save rule'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </BottomSheetModal>

      <PickerSheet
        visible={pickerKind !== null}
        title={
          pickerKind === 'toAccount'
            ? 'To account'
            : pickerKind === 'category'
              ? 'Category'
              : 'Account'
        }
        options={pickerOptions}
        selectedId={
          pickerKind === 'toAccount'
            ? form.toAccountId
            : pickerKind === 'category'
              ? form.categoryId
              : form.accountId
        }
        onSelect={(id) => {
          if (pickerKind === 'account') {
            onChangeForm((p) => ({ ...p, accountId: id }));
          } else if (pickerKind === 'toAccount') {
            onChangeForm((p) => ({ ...p, toAccountId: id }));
          } else if (pickerKind === 'category') {
            onChangeForm((p) => ({ ...p, categoryId: id }));
          }
          onChangePickerKind(null);
        }}
        onClose={() => onChangePickerKind(null)}
      />

      <DatePickerSheet
        visible={datePickerVisible}
        valueMs={form.nextDue}
        onSelect={(ms) => onChangeForm((p) => ({ ...p, nextDue: ms }))}
        onClose={() => onChangeDatePickerVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  input: {
    height: 48,
  },
  selector: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  secondaryBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
