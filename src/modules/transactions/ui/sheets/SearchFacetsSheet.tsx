import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';

import {
  BottomSheetModal,
  SegmentedControl,
  SheetHeader,
  useAppTheme,
  useCurrencyConfig,
} from '@/core';
import { SOURCE_OPTIONS } from '../../hooks/useSearchController';
import type { TransactionSource, TransactionType } from '../../schema';

const TYPE_OPTIONS: ReadonlyArray<{ value: TransactionType | 'all'; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

interface SearchFacetsSheetProps {
  visible: boolean;
  typeFilter: TransactionType | null;
  minRupees: string;
  maxRupees: string;
  selectedAccountName: string | null;
  selectedCategoryName: string | null;
  source: TransactionSource | null;
  excludeReimbursable: boolean;
  hasAttachmentOnly: boolean;
  needsReviewOnly: boolean;
  onChangeType: (type: TransactionType | null) => void;
  onChangeMin: (val: string) => void;
  onChangeMax: (val: string) => void;
  onPickFacet: (mode: 'account' | 'category' | 'source') => void;
  onToggleReimbursable: (val: boolean) => void;
  onToggleAttachment: (val: boolean) => void;
  onToggleNeedsReview: (val: boolean) => void;
  onClose: () => void;
}

export function SearchFacetsSheet({
  visible,
  typeFilter,
  minRupees,
  maxRupees,
  selectedAccountName,
  selectedCategoryName,
  source,
  excludeReimbursable,
  hasAttachmentOnly,
  needsReviewOnly,
  onChangeType,
  onChangeMin,
  onChangeMax,
  onPickFacet,
  onToggleReimbursable,
  onToggleAttachment,
  onToggleNeedsReview,
  onClose,
}: SearchFacetsSheetProps) {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();

  const inputStyle = [
    theme.typography.body,
    theme.typography.amountTabular,
    styles.amountInput,
    {
      minHeight: theme.touch.minTarget,
      paddingHorizontal: theme.spacing.md,
      borderRadius: theme.radius.compact,
      borderWidth: theme.touch.hairline,
      borderColor: theme.colors.border.hairline,
      backgroundColor: theme.colors.bg.subtle,
      color: theme.colors.ink.primary,
    },
  ];

  const rows = [
    {
      label: 'Account',
      value: selectedAccountName ?? 'All accounts',
      onPress: () => onPickFacet('account'),
    },
    {
      label: 'Category',
      value: selectedCategoryName ?? 'All categories',
      onPress: () => onPickFacet('category'),
    },
    {
      label: 'Source',
      value: SOURCE_OPTIONS.find((s) => s.id === (source ?? '__all__'))?.label ?? 'All sources',
      onPress: () => onPickFacet('source'),
    },
  ];

  const toggles = [
    {
      label: 'Exclude reimbursable #tags',
      value: excludeReimbursable,
      onChange: onToggleReimbursable,
    },
    {
      label: 'Has photo receipt only',
      value: hasAttachmentOnly,
      onChange: onToggleAttachment,
    },
    {
      label: 'Needs review only',
      value: needsReviewOnly,
      onChange: onToggleNeedsReview,
    },
  ];

  return (
    <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="88%">
      <SheetHeader title="Search filters" onClose={onClose} />

      <ScrollView keyboardShouldPersistTaps="handled">
        <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
          <SegmentedControl
            options={TYPE_OPTIONS}
            value={typeFilter ?? 'all'}
            onChange={(val) => onChangeType(val === 'all' ? null : val)}
          />

          <View style={[styles.amountRow, { gap: theme.spacing.sm }]}>
            <TextInput
              value={minRupees}
              onChangeText={onChangeMin}
              keyboardType="decimal-pad"
              placeholder={`Min ${currency.symbol.trim()}`}
              placeholderTextColor={theme.colors.ink.muted}
              style={inputStyle}
            />
            <TextInput
              value={maxRupees}
              onChangeText={onChangeMax}
              keyboardType="decimal-pad"
              placeholder={`Max ${currency.symbol.trim()}`}
              placeholderTextColor={theme.colors.ink.muted}
              style={inputStyle}
            />
          </View>

          <View
            style={{
              borderTopWidth: theme.touch.hairline,
              borderBottomWidth: theme.touch.hairline,
              borderColor: theme.colors.border.hairline,
            }}
          >
            {rows.map((row, idx, arr) => (
              <Pressable
                key={row.label}
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={row.onPress}
                style={[
                  styles.facetRow,
                  {
                    minHeight: theme.touch.minTarget,
                    borderBottomWidth: idx === arr.length - 1 ? 0 : theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                  },
                ]}
              >
                <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                  {row.label}
                </Text>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  {row.value}
                </Text>
              </Pressable>
            ))}
          </View>

          {toggles.map((toggle) => (
            <View key={toggle.label} style={[styles.facetRow, { minHeight: theme.touch.minTarget }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                {toggle.label}
              </Text>
              <Switch
                value={toggle.value}
                onValueChange={toggle.onChange}
                trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
                thumbColor={theme.colors.bg.surface}
              />
            </View>
          ))}
        </View>
      </ScrollView>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  amountRow: { flexDirection: 'row', alignItems: 'center' },
  amountInput: { flex: 1 },
  facetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
