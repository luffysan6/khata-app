import {
  AttachmentPickerSheet,
  ConfirmSheet,
  DatePickerSheet,
  ImageViewerModal,
  PickerSheet,
  SplitEditorSheet,
  TagSelectSheet,
  keypadStringToMinor,
  type PickerOption,
} from '@/core';
import type { AccountRow } from '@/modules/accounts';
import type { CategoryRow } from '@/modules/categories';
import type { SplitDraftItem } from '@/modules/splits';
import type { TagRow } from '@/modules/tags';
import type { TransactionType } from '../../schema';

interface TransactionDetailSheetsProps {
  type: TransactionType;
  amountRaw: string;
  occurredAt: number;
  dateSheetOpen: boolean;
  accountSheetTarget: 'from' | 'to' | null;
  accountOptions: PickerOption[];
  accountId: string;
  toAccountId: string | null;
  accounts: readonly AccountRow[];
  attachmentSheetOpen: boolean;
  attachmentUri: string | null;
  viewerOpen: boolean;
  splitSheetOpen: boolean;
  activeCategories: readonly CategoryRow[];
  splitsDraft: SplitDraftItem[];
  categoryId: string | null;
  tagSheetOpen: boolean;
  allTags: readonly TagRow[];
  selectedTagIds: string[];
  confirmDeleteOpen: boolean;
  onSelectDate: (ms: number) => void;
  onCloseDate: () => void;
  onSelectAccount: (id: string) => void;
  onSelectToAccount: (id: string | null) => void;
  onCloseAccount: () => void;
  onTakePhoto: () => Promise<void>;
  onChooseGallery: () => Promise<void>;
  onRemoveAttachment: () => void;
  onCloseAttachment: () => void;
  onCloseViewer: () => void;
  onApplySplits: (lines: SplitDraftItem[]) => void;
  onClearSplit: () => void;
  onCloseSplit: () => void;
  onToggleTag: (id: string) => void;
  onCreateTag: (name: string) => Promise<void>;
  onCloseTag: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: () => void;
}

export function TransactionDetailSheets({
  type,
  amountRaw,
  occurredAt,
  dateSheetOpen,
  accountSheetTarget,
  accountOptions,
  accountId,
  toAccountId,
  accounts,
  attachmentSheetOpen,
  attachmentUri,
  viewerOpen,
  splitSheetOpen,
  activeCategories,
  splitsDraft,
  categoryId,
  tagSheetOpen,
  allTags,
  selectedTagIds,
  confirmDeleteOpen,
  onSelectDate,
  onCloseDate,
  onSelectAccount,
  onSelectToAccount,
  onCloseAccount,
  onTakePhoto,
  onChooseGallery,
  onRemoveAttachment,
  onCloseAttachment,
  onCloseViewer,
  onApplySplits,
  onClearSplit,
  onCloseSplit,
  onToggleTag,
  onCreateTag,
  onCloseTag,
  onCancelDelete,
  onConfirmDelete,
}: TransactionDetailSheetsProps) {
  return (
    <>
      <DatePickerSheet
        visible={dateSheetOpen}
        valueMs={occurredAt}
        onSelect={onSelectDate}
        onClose={onCloseDate}
      />

      <PickerSheet
        visible={accountSheetTarget !== null}
        title={accountSheetTarget === 'to' ? 'To account' : 'Account'}
        options={accountOptions}
        selectedId={accountSheetTarget === 'to' ? toAccountId : accountId}
        onSelect={(nextId) => {
          if (accountSheetTarget === 'to') {
            onSelectToAccount(nextId);
          } else {
            onSelectAccount(nextId);
            if (type === 'transfer' && toAccountId === nextId) {
              onSelectToAccount(accounts.find((a) => a.id !== nextId)?.id ?? null);
            }
          }
        }}
        onClose={onCloseAccount}
      />

      <AttachmentPickerSheet
        visible={attachmentSheetOpen}
        hasExisting={attachmentUri !== null}
        onTakePhoto={onTakePhoto}
        onChooseGallery={onChooseGallery}
        onRemove={onRemoveAttachment}
        onClose={onCloseAttachment}
      />

      <ImageViewerModal uri={viewerOpen ? attachmentUri : null} onClose={onCloseViewer} />

      <SplitEditorSheet
        visible={splitSheetOpen}
        totalAmountMinor={keypadStringToMinor(amountRaw)}
        categories={activeCategories.map((c) => ({ id: c.id, name: c.name, color: c.color }))}
        initialSplits={splitsDraft}
        defaultCategoryId={categoryId}
        onApply={onApplySplits}
        onClearSplit={onClearSplit}
        onClose={onCloseSplit}
      />

      <TagSelectSheet
        visible={tagSheetOpen}
        options={allTags.map((t) => ({
          id: t.id,
          label: t.name,
          color: t.color,
          badge: t.reimbursable ? 'Reimbursable' : undefined,
        }))}
        selectedIds={selectedTagIds}
        onToggle={onToggleTag}
        onCreateTag={onCreateTag}
        onClose={onCloseTag}
      />

      <ConfirmSheet
        visible={confirmDeleteOpen}
        title="Delete entry"
        message="This entry will be removed from your ledger and totals."
        confirmLabel="Delete"
        onCancel={onCancelDelete}
        onConfirm={onConfirmDelete}
      />
    </>
  );
}
