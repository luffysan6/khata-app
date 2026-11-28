import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  BottomSheetModal,
  PickerSheet,
  SegmentedControl,
  SheetHeader,
  useAppTheme,
  type PickerOption,
} from '@/core';
import type { AccountRow } from '@/modules/accounts';
import type { CategoryRow } from '@/modules/categories';
import type { RuleTab } from '../components/RuleListRow';

interface RuleFormSheetProps {
  visible: boolean;
  tab: RuleTab;
  term: string;
  targetCategoryId: string;
  targetAccountId: string;
  intentKind: 'expense' | 'income';
  categories: readonly CategoryRow[];
  accounts: readonly AccountRow[];
  saving: boolean;
  formError: string | null;
  onChangeTerm: (text: string) => void;
  onChangeCategoryId: (id: string) => void;
  onChangeAccountId: (id: string) => void;
  onChangeIntentKind: (kind: 'expense' | 'income') => void;
  onSave: () => void;
  onClose: () => void;
}

const INTENT_OPTIONS: ReadonlyArray<{ value: 'expense' | 'income'; label: string }> = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

export function RuleFormSheet({
  visible,
  tab,
  term,
  targetCategoryId,
  targetAccountId,
  intentKind,
  categories,
  accounts,
  saving,
  formError,
  onChangeTerm,
  onChangeCategoryId,
  onChangeAccountId,
  onChangeIntentKind,
  onSave,
  onClose,
}: RuleFormSheetProps) {
  const theme = useAppTheme();
  const [pickerOpen, setPickerOpen] = useState(false);

  const selectedCategory = categories.find((c) => c.id === targetCategoryId);
  const selectedAccount = accounts.find((a) => a.id === targetAccountId);

  const pickerOptions: PickerOption[] = useMemo(() => {
    if (tab === 'aliases') {
      return accounts.map((a) => ({ id: a.id, label: a.name, meta: a.type.toUpperCase() }));
    }
    return categories.map((c) => ({ id: c.id, label: c.name, dotColor: c.color }));
  }, [accounts, categories, tab]);

  const title =
    tab === 'categories'
      ? 'Add category keyword'
      : tab === 'aliases'
        ? 'Add @account alias'
        : 'Add intent word';

  const placeholder =
    tab === 'categories'
      ? 'Keyword (e.g. swiggy, metro)'
      : tab === 'aliases'
        ? 'Alias (e.g. hdfc, wallet)'
        : 'Word (e.g. refunded, cashback)';

  return (
    <>
      <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="70%">
        <SheetHeader title={title} onClose={onClose} closeLabel="Close" />

        <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
          <TextInput
            value={term}
            onChangeText={onChangeTerm}
            placeholder={placeholder}
            placeholderTextColor={theme.colors.ink.muted}
            autoCapitalize="none"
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

          {tab === 'intent' ? (
            <SegmentedControl
              options={INTENT_OPTIONS}
              value={intentKind}
              onChange={onChangeIntentKind}
            />
          ) : (
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => setPickerOpen(true)}
              style={[
                styles.selector,
                {
                  borderBottomWidth: theme.touch.hairline,
                  borderBottomColor: theme.colors.border.hairline,
                },
              ]}
            >
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                {tab === 'aliases' ? 'Account' : 'Category'}
              </Text>
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                {tab === 'aliases'
                  ? selectedAccount?.name ?? 'Select account'
                  : selectedCategory?.name ?? 'Select category'}
              </Text>
            </Pressable>
          )}

          {formError ? (
            <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
              {formError}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.rippleOnAccent }}
            onPress={onSave}
            disabled={saving}
            style={[
              styles.saveBtn,
              {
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
      </BottomSheetModal>

      <PickerSheet
        visible={pickerOpen}
        title={tab === 'aliases' ? 'Target account' : 'Target category'}
        options={pickerOptions}
        selectedId={tab === 'aliases' ? targetAccountId : targetCategoryId}
        onSelect={(id) => {
          if (tab === 'aliases') {
            onChangeAccountId(id);
          } else {
            onChangeCategoryId(id);
          }
          setPickerOpen(false);
        }}
        onClose={() => setPickerOpen(false)}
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
  saveBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
