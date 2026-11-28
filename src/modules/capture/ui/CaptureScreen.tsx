import { useRef, type ComponentRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AttachmentPickerSheet,
  CategoryStrip,
  DatePickerSheet,
  NumericKeypad,
  PickerSheet,
  RegistryBannerSlot,
  SegmentedControl,
  formatLiveAmountDisplay,
  useAppTheme,
  useCurrencyConfig,
  useKeyboardOverlap,
} from '@/core';
import type { TransactionType } from '@/modules/transactions';
import { useCaptureController } from '../hooks/useCaptureController';
import { CaptureAccountNoteBar } from './components/CaptureAccountNoteBar';
import { CaptureTopBar } from './components/CaptureTopBar';

const TYPE_OPTIONS: ReadonlyArray<{ value: TransactionType; label: string }> = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

export function CaptureScreen() {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const keyboardOverlap = useKeyboardOverlap(rootRef);
  const ctrl = useCaptureController();

  const amountColor =
    ctrl.type === 'income'
      ? theme.colors.money.income
      : ctrl.type === 'transfer'
        ? theme.colors.ink.secondary
        : theme.colors.ink.primary;

  const formattedAmount = formatLiveAmountDisplay(ctrl.amountRaw, currency.symbol, currency.grouping);
  const amountFontSize =
    formattedAmount.length > 13
      ? 32
      : formattedAmount.length > 10
        ? 36
        : theme.typography.display.fontSize;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <View ref={rootRef} style={[styles.container, { paddingBottom: keyboardOverlap }]}>
        <CaptureTopBar
          occurredAt={ctrl.occurredAt}
          onOpenDate={() => ctrl.setDateSheetOpen(true)}
          onOpenLedger={ctrl.openLedger}
        />

        <RegistryBannerSlot slot="capture.top" />

        <View
          style={[
            styles.amountSection,
            { paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md },
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              theme.typography.display,
              {
                fontSize: amountFontSize,
                lineHeight: amountFontSize + 6,
                color: amountColor,
                textAlign: 'right',
                width: '100%',
              },
            ]}
          >
            {formattedAmount}
          </Text>
          <View style={[styles.statusSlot, { marginTop: theme.spacing.xs }]}>
            {ctrl.statusMessage ? (
              <Text
                style={[
                  theme.typography.meta,
                  {
                    color: ctrl.statusMessage.startsWith('Saved')
                      ? theme.colors.money.income
                      : theme.colors.money.danger,
                    textAlign: 'right',
                  },
                ]}
              >
                {ctrl.statusMessage}
              </Text>
            ) : null}
          </View>
        </View>

        <View
          style={[
            styles.bottomZone,
            {
              paddingHorizontal: theme.spacing.lg,
              paddingTop: theme.spacing.md,
              paddingBottom: theme.spacing.lg,
              borderTopWidth: theme.touch.hairline,
              borderTopColor: theme.colors.border.hairline,
              gap: theme.spacing.sm,
            },
          ]}
        >
          <SegmentedControl
            options={TYPE_OPTIONS}
            value={ctrl.type}
            onChange={ctrl.handleTypeChange}
          />

          {ctrl.type !== 'transfer' ? (
            <View style={styles.categoryWrap}>
              <CategoryStrip
                categories={ctrl.activeCategories}
                selectedId={ctrl.categoryId}
                onSelect={ctrl.setCategoryId}
                allowNone
                noneLabel="Uncategorized"
              />
            </View>
          ) : null}

          <CaptureAccountNoteBar
            type={ctrl.type}
            accountName={ctrl.selectedAccount?.name ?? 'Select'}
            toAccountName={ctrl.selectedToAccount?.name ?? 'Select'}
            note={ctrl.note}
            attachmentUri={ctrl.attachment.attachmentUri}
            onChangeNote={ctrl.setNote}
            onFocusChange={ctrl.setNoteFocused}
            onPickAccount={ctrl.setAccountSheetTarget}
            onOpenAttachment={() => ctrl.setAttachmentSheetOpen(true)}
          />

          {!ctrl.noteFocused ? (
            <NumericKeypad
              onKeyPress={ctrl.handleKeyPress}
              onLongBackspace={ctrl.handleLongBackspace}
            />
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save transaction"
            android_ripple={{ color: theme.colors.rippleOnAccent }}
            onPress={ctrl.handleSave}
            disabled={ctrl.saving}
            style={[
              styles.saveButton,
              {
                minHeight: 52,
                borderRadius: theme.radius.control,
                backgroundColor: theme.colors.accent,
                opacity: ctrl.saving ? 0.7 : 1,
              },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
              {ctrl.saving ? 'Saving' : 'Save'}
            </Text>
          </Pressable>
        </View>
      </View>

      <DatePickerSheet
        visible={ctrl.dateSheetOpen}
        valueMs={ctrl.occurredAt}
        onSelect={ctrl.setOccurredAt}
        onClose={() => ctrl.setDateSheetOpen(false)}
      />

      <PickerSheet
        visible={ctrl.accountSheetTarget !== null}
        title={ctrl.accountSheetTarget === 'to' ? 'To account' : 'Account'}
        options={ctrl.accountOptions}
        selectedId={ctrl.accountSheetTarget === 'to' ? ctrl.toAccountId : ctrl.accountId}
        onSelect={ctrl.handleSelectAccount}
        onClose={() => ctrl.setAccountSheetTarget(null)}
      />

      <AttachmentPickerSheet
        visible={ctrl.attachmentSheetOpen}
        hasExisting={ctrl.attachment.attachmentUri !== null}
        onTakePhoto={ctrl.attachment.takePhoto}
        onChooseGallery={ctrl.attachment.chooseGallery}
        onRemove={ctrl.attachment.removeAttachment}
        onClose={() => ctrl.setAttachmentSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  amountSection: {
    flex: 1,
    minHeight: 64,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  statusSlot: { height: 18, justifyContent: 'center', width: '100%' },
  bottomZone: { width: '100%' },
  categoryWrap: { minHeight: 40, justifyContent: 'center' },
  saveButton: { width: '100%', alignItems: 'center', justifyContent: 'center' },
});
