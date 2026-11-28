import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { BottomSheetModal, SegmentedControl, SheetHeader, useAppTheme } from '@/core';
import type { AccountType, AccountWithBalance } from '../../schema';

interface AccountFormSheetProps {
  visible: boolean;
  editingAccount: AccountWithBalance | null;
  name: string;
  type: AccountType;
  openingText: string;
  saving: boolean;
  formError: string | null;
  onChangeName: (value: string) => void;
  onChangeType: (value: AccountType) => void;
  onChangeOpeningText: (value: string) => void;
  onSave: () => void;
  onToggleArchive: () => void;
  onClose: () => void;
}

const ACCOUNT_TYPES: ReadonlyArray<{ value: AccountType; label: string }> = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank', label: 'Bank' },
  { value: 'card', label: 'Card' },
];

export function AccountFormSheet({
  visible,
  editingAccount,
  name,
  type,
  openingText,
  saving,
  formError,
  onChangeName,
  onChangeType,
  onChangeOpeningText,
  onSave,
  onToggleArchive,
  onClose,
}: AccountFormSheetProps) {
  const theme = useAppTheme();

  return (
    <BottomSheetModal visible={visible} onClose={onClose} maxHeightPercent="75%">
      <SheetHeader
        title={editingAccount ? 'Edit account' : 'New account'}
        onClose={onClose}
        closeLabel="Close"
      />

      <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
        <SegmentedControl options={ACCOUNT_TYPES} value={type} onChange={onChangeType} />

        <TextInput
          value={name}
          onChangeText={onChangeName}
          placeholder="Account name (e.g. HDFC, Wallet)"
          placeholderTextColor={theme.colors.ink.muted}
          maxLength={40}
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
          value={openingText}
          onChangeText={onChangeOpeningText}
          placeholder="Opening balance (e.g. 5000)"
          placeholderTextColor={theme.colors.ink.muted}
          keyboardType="numbers-and-punctuation"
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

        {formError ? (
          <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
            {formError}
          </Text>
        ) : null}

        <View style={[styles.actions, { gap: theme.spacing.md, marginTop: theme.spacing.xs }]}>
          {editingAccount ? (
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={onToggleArchive}
              disabled={saving}
              style={[
                styles.secondaryBtn,
                {
                  minHeight: theme.touch.minTarget,
                  paddingHorizontal: theme.spacing.lg,
                  borderRadius: theme.radius.control,
                  borderWidth: theme.touch.hairline,
                  borderColor: theme.colors.border.hairline,
                },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
                {editingAccount.archived ? 'Restore' : 'Archive'}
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
              {saving ? 'Saving...' : 'Save account'}
            </Text>
          </Pressable>
        </View>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create({
  input: {
    height: 48,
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
