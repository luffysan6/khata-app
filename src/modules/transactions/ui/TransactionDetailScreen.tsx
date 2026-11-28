import { useRef, type ComponentRef } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CategoryStrip,
  NumericKeypad,
  ScreenHeader,
  SegmentedControl,
  applyKeypadKey,
  formatLiveAmountDisplay,
  useAppTheme,
  useCurrencyConfig,
  useKeyboardOverlap,
  type KeypadKey,
} from '@/core';
import { useTransactionDetailController } from '../hooks/useTransactionDetailController';
import type { TransactionType } from '../schema';
import { DetailActionsSection } from './components/DetailActionsSection';
import { DetailFieldsTable } from './components/DetailFieldsTable';
import { TransactionDetailSheets } from './sheets/TransactionDetailSheets';

const TYPE_OPTIONS: ReadonlyArray<{ value: TransactionType; label: string }> = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

export function TransactionDetailScreen() {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const keyboardOverlap = useKeyboardOverlap(rootRef);
  const ctrl = useTransactionDetailController();

  if (ctrl.loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]} />
    );
  }

  if (ctrl.notFound) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
        <View style={[styles.center, { padding: theme.spacing.xl, gap: theme.spacing.md }]}>
          <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
            Entry not found
          </Text>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => ctrl.router.back()}
            style={{ minHeight: theme.touch.minTarget, justifyContent: 'center' }}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Back to ledger
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const amountColor =
    ctrl.type === 'income'
      ? theme.colors.money.income
      : ctrl.type === 'transfer'
        ? theme.colors.ink.secondary
        : theme.colors.ink.primary;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <View ref={rootRef} style={[styles.container, { paddingBottom: keyboardOverlap }]}>
        <ScreenHeader
          title="Edit entry"
          onBack={() => ctrl.router.back()}
          rightSlot={
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={ctrl.handleDuplicate}
              style={[
                styles.headerAction,
                { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                Duplicate
              </Text>
            </Pressable>
          }
        />

        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: theme.spacing.lg, gap: theme.spacing.lg }}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit amount"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => {
              Keyboard.dismiss();
              ctrl.setKeypadOpen((prev) => !prev);
            }}
            style={[
              styles.amountBox,
              {
                paddingVertical: theme.spacing.md,
                borderBottomWidth: theme.touch.hairline,
                borderBottomColor: theme.colors.border.hairline,
              },
            ]}
          >
            <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
              Amount (tap to edit)
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[theme.typography.display, { color: amountColor, textAlign: 'right' }]}
            >
              {formatLiveAmountDisplay(ctrl.amountRaw, currency.symbol, currency.grouping)}
            </Text>
          </Pressable>

          {ctrl.keypadOpen ? (
            <View style={{ gap: theme.spacing.sm }}>
              <NumericKeypad
                onKeyPress={(key: KeypadKey) => {
                  ctrl.setErrorMsg(null);
                  ctrl.setAmountRaw((prev) => applyKeypadKey(prev, key));
                }}
                onLongBackspace={() => ctrl.setAmountRaw('')}
              />
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => ctrl.setKeypadOpen(false)}
                style={[styles.donePadBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Done
                </Text>
              </Pressable>
            </View>
          ) : null}

          <View style={{ gap: theme.spacing.lg }}>
            <SegmentedControl
              options={TYPE_OPTIONS}
              value={ctrl.type}
              onChange={ctrl.handleTypeChange}
            />

            {ctrl.type !== 'transfer' ? (
              <View style={{ gap: theme.spacing.sm }}>
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                  Category
                </Text>
                {ctrl.splitsDraft.length >= 2 ? (
                  <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                    {`Split across ${ctrl.splitsDraft.length} categories · tap Split by category below to edit`}
                  </Text>
                ) : (
                  <CategoryStrip
                    categories={ctrl.activeCategories}
                    selectedId={ctrl.categoryId}
                    onSelect={ctrl.setCategoryId}
                    allowNone
                    noneLabel="Uncategorized"
                  />
                )}
              </View>
            ) : null}

            <DetailFieldsTable
              type={ctrl.type}
              accountName={ctrl.selectedAccount?.name ?? 'Select'}
              toAccountName={ctrl.selectedToAccount?.name ?? 'Select'}
              occurredAt={ctrl.occurredAt}
              hasAttachment={ctrl.attachment.attachmentUri !== null}
              splitsCount={ctrl.splitsDraft.length}
              amountRaw={ctrl.amountRaw}
              selectedTagNames={ctrl.selectedTagNames}
              onPickAccount={ctrl.setAccountSheetTarget}
              onOpenDate={() => ctrl.setDateSheetOpen(true)}
              onOpenAttachment={() => ctrl.setAttachmentSheetOpen(true)}
              onOpenSplit={() => ctrl.setSplitSheetOpen(true)}
              onOpenTags={() => ctrl.setTagSheetOpen(true)}
              onError={ctrl.setErrorMsg}
            />

            <DetailActionsSection
              attachmentUri={ctrl.attachment.attachmentUri}
              note={ctrl.note}
              errorMsg={ctrl.errorMsg}
              saving={ctrl.saving}
              onOpenViewer={() => ctrl.setViewerOpen(true)}
              onChangeNote={ctrl.setNote}
              onFocusNote={() => {
                ctrl.setKeypadOpen(false);
                setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
              }}
              onSave={ctrl.handleSave}
              onOpenDelete={() => ctrl.setConfirmDeleteOpen(true)}
            />
          </View>
        </ScrollView>
      </View>

      <TransactionDetailSheets
        type={ctrl.type}
        amountRaw={ctrl.amountRaw}
        occurredAt={ctrl.occurredAt}
        dateSheetOpen={ctrl.dateSheetOpen}
        accountSheetTarget={ctrl.accountSheetTarget}
        accountOptions={ctrl.accountOptions}
        accountId={ctrl.accountId}
        toAccountId={ctrl.toAccountId}
        accounts={ctrl.accounts}
        attachmentSheetOpen={ctrl.attachmentSheetOpen}
        attachmentUri={ctrl.attachment.attachmentUri}
        viewerOpen={ctrl.viewerOpen}
        splitSheetOpen={ctrl.splitSheetOpen}
        activeCategories={ctrl.activeCategories}
        splitsDraft={ctrl.splitsDraft}
        categoryId={ctrl.categoryId}
        tagSheetOpen={ctrl.tagSheetOpen}
        allTags={ctrl.allTags}
        selectedTagIds={ctrl.selectedTagIds}
        confirmDeleteOpen={ctrl.confirmDeleteOpen}
        onSelectDate={ctrl.setOccurredAt}
        onCloseDate={() => ctrl.setDateSheetOpen(false)}
        onSelectAccount={ctrl.setAccountId}
        onSelectToAccount={ctrl.setToAccountId}
        onCloseAccount={() => ctrl.setAccountSheetTarget(null)}
        onTakePhoto={ctrl.attachment.takePhoto}
        onChooseGallery={ctrl.attachment.chooseGallery}
        onRemoveAttachment={ctrl.attachment.removeAttachment}
        onCloseAttachment={() => ctrl.setAttachmentSheetOpen(false)}
        onCloseViewer={() => ctrl.setViewerOpen(false)}
        onApplySplits={(nextLines) => {
          ctrl.setSplitsDraft(nextLines);
          ctrl.setErrorMsg(null);
        }}
        onClearSplit={() => {
          ctrl.setSplitsDraft([]);
          ctrl.setErrorMsg(null);
        }}
        onCloseSplit={() => ctrl.setSplitSheetOpen(false)}
        onToggleTag={ctrl.handleToggleTag}
        onCreateTag={ctrl.handleCreateTag}
        onCloseTag={() => ctrl.setTagSheetOpen(false)}
        onCancelDelete={() => ctrl.setConfirmDeleteOpen(false)}
        onConfirmDelete={ctrl.handleConfirmDelete}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  headerAction: { alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  amountBox: { gap: 4 },
  donePadBtn: { alignItems: 'flex-end', justifyContent: 'center' },
});
