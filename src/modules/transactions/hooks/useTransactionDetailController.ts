import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  formatMoney,
  keypadStringToMinor,
  minorToKeypadString,
  recordDiagnostic,
  useStagedAttachment,
  useUndoStore,
} from '@/core';
import { getActiveAccounts, type AccountRow } from '@/modules/accounts';
import { getCategoriesMostUsedFirst, type CategoryRow } from '@/modules/categories';
import {
  getSplitsForTransaction,
  saveSplitsForTransaction,
  validateSplitsForTotal,
  type SplitDraftItem,
} from '@/modules/splits';
import {
  createTag,
  getActiveTags,
  getTagsForTransaction,
  setTagsForTransaction,
  type TagRow,
} from '@/modules/tags';
import type { TransactionType } from '../schema';
import {
  deleteTransaction,
  duplicateTransaction,
  getTransactionDetail,
  restoreTransaction,
  updateTransaction,
} from '../service';

export function useTransactionDetailController() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<CategoryRow[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<CategoryRow[]>([]);
  const [allTags, setAllTags] = useState<TagRow[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<string[]>([]);

  const [type, setType] = useState<TransactionType>('expense');
  const [amountRaw, setAmountRaw] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [accountId, setAccountId] = useState('');
  const [toAccountId, setToAccountId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [occurredAt, setOccurredAt] = useState<number>(Date.now());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [keypadOpen, setKeypadOpen] = useState(false);
  const [dateSheetOpen, setDateSheetOpen] = useState(false);
  const [accountSheetTarget, setAccountSheetTarget] = useState<'from' | 'to' | null>(null);
  const [attachmentSheetOpen, setAttachmentSheetOpen] = useState(false);
  const [tagSheetOpen, setTagSheetOpen] = useState(false);
  const [splitSheetOpen, setSplitSheetOpen] = useState(false);
  const [splitsDraft, setSplitsDraft] = useState<SplitDraftItem[]>([]);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const hadSplitsRef = useRef(false);
  const clearError = useCallback(() => setErrorMsg(null), []);
  const attachment = useStagedAttachment({
    onDenied: setErrorMsg,
    onChanged: clearError,
  });

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      const [tx, accs, expCats, incCats, availableTags, txTags, txSplits] = await Promise.all([
        getTransactionDetail(id),
        getActiveAccounts(),
        getCategoriesMostUsedFirst('expense'),
        getCategoriesMostUsedFirst('income'),
        getActiveTags(),
        getTagsForTransaction(id),
        getSplitsForTransaction(id),
      ]);

      if (!active) {
        return;
      }

      setAccounts(accs);
      setExpenseCategories(expCats);
      setIncomeCategories(incCats);
      setAllTags(availableTags);
      setSelectedTagIds(txTags.map((t) => t.id));
      const loadedSplits: SplitDraftItem[] = txSplits.map((s) => ({
        categoryId: s.categoryId,
        amountMinor: s.amountMinor,
        note: s.note,
      }));
      setSplitsDraft(loadedSplits);
      hadSplitsRef.current = loadedSplits.length >= 2;

      if (!tx) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setType(tx.type);
      setAmountRaw(minorToKeypadString(tx.amountMinor));
      setCategoryId(tx.categoryId);
      setAccountId(tx.accountId);
      setToAccountId(tx.toAccountId);
      setNote(tx.note);
      setOccurredAt(tx.occurredAt);
      attachment.resetWithPersisted(tx.attachmentUri ?? null);
      setLoading(false);
    }

    load().catch(() => {
      if (active) {
        setNotFound(true);
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const activeCategories = useMemo(
    () => (type === 'income' ? incomeCategories : type === 'expense' ? expenseCategories : []),
    [type, incomeCategories, expenseCategories]
  );

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === accountId) ?? null,
    [accounts, accountId]
  );
  const selectedToAccount = useMemo(
    () => accounts.find((a) => a.id === toAccountId) ?? null,
    [accounts, toAccountId]
  );

  const selectedTagNames = useMemo(() => {
    const idSet = new Set(selectedTagIds);
    return allTags.filter((t) => idSet.has(t.id)).map((t) => `#${t.name}`);
  }, [allTags, selectedTagIds]);

  const accountOptions = useMemo(
    () => accounts.map((a) => ({ id: a.id, label: a.name, meta: a.type.toUpperCase() })),
    [accounts]
  );

  const handleToggleTag = useCallback(
    async (tagId: string) => {
      if (!id) {
        return;
      }
      const nextIds = selectedTagIds.includes(tagId)
        ? selectedTagIds.filter((existing) => existing !== tagId)
        : [...selectedTagIds, tagId];
      setSelectedTagIds(nextIds);
      await setTagsForTransaction(id, nextIds);
    },
    [id, selectedTagIds]
  );

  const handleCreateTag = useCallback(
    async (rawName: string) => {
      if (!id) {
        return;
      }
      const created = await createTag({
        name: rawName,
        color: '#475569',
        reimbursable: rawName.trim().toLowerCase() === 'reimbursable',
      });
      const updatedTags = await getActiveTags();
      setAllTags(updatedTags);
      if (!selectedTagIds.includes(created.id)) {
        const nextIds = [...selectedTagIds, created.id];
        setSelectedTagIds(nextIds);
        await setTagsForTransaction(id, nextIds);
      }
    },
    [id, selectedTagIds]
  );

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategoryId(null);
    setErrorMsg(null);
    if (nextType === 'transfer' && (!toAccountId || toAccountId === accountId)) {
      setToAccountId(accounts.find((a) => a.id !== accountId)?.id ?? null);
    }
  };

  const handleSave = async () => {
    if (!id || saving) {
      return;
    }

    const amountMinor = keypadStringToMinor(amountRaw);
    if (amountMinor <= 0) {
      setErrorMsg('Amount must be greater than zero');
      return;
    }
    if (type === 'transfer') {
      if (!toAccountId) {
        setErrorMsg('Select destination account');
        return;
      }
      if (toAccountId === accountId) {
        setErrorMsg('Accounts must differ');
        return;
      }
    } else if (splitsDraft.length >= 2) {
      const splitValidation = validateSplitsForTotal(splitsDraft, amountMinor);
      if (!splitValidation.ok) {
        setErrorMsg(
          `Split sum does not match ${formatMoney(amountMinor)}. Tap Split by category to adjust.`
        );
        return;
      }
    }

    const primaryCategoryId =
      type === 'transfer'
        ? null
        : splitsDraft.length >= 2
          ? (splitsDraft[0]?.categoryId ?? categoryId)
          : categoryId;

    setSaving(true);
    setErrorMsg(null);
    try {
      await updateTransaction(id, {
        type,
        amountMinor,
        accountId,
        toAccountId: type === 'transfer' ? toAccountId : null,
        categoryId: primaryCategoryId,
        note,
        occurredAt,
        attachmentUri: attachment.attachmentUri,
      });
      if (type === 'transfer') {
        if (hadSplitsRef.current) {
          await saveSplitsForTransaction(id, amountMinor, []);
        }
      } else if (splitsDraft.length >= 2 || hadSplitsRef.current) {
        await saveSplitsForTransaction(id, amountMinor, splitsDraft);
      }
      attachment.commitStaged();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined
      );
      router.back();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async () => {
    if (!id || saving) {
      return;
    }
    const copy = await duplicateTransaction(id);
    if (copy) {
      await Haptics.selectionAsync().catch(() => undefined);
      router.replace(`/transaction/${copy.id}`);
    }
  };

  const handleConfirmDelete = async () => {
    if (!id) {
      return;
    }
    try {
      const deleted = await deleteTransaction(id);
      if (deleted) {
        useUndoStore.getState().showUndo('Entry deleted', async () => {
          await restoreTransaction(id);
        });
      }
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined
      );
      setConfirmDeleteOpen(false);
      router.back();
    } catch (err: unknown) {
      setErrorMsg(recordDiagnostic('transaction.delete', err));
    }
  };

  return {
    router,
    loading,
    notFound,
    accounts,
    allTags,
    selectedTagIds,
    selectedTagNames,
    activeCategories,
    accountOptions,
    selectedAccount,
    selectedToAccount,
    type,
    amountRaw,
    setAmountRaw,
    categoryId,
    setCategoryId,
    accountId,
    setAccountId,
    toAccountId,
    setToAccountId,
    note,
    setNote,
    occurredAt,
    setOccurredAt,
    attachment,
    errorMsg,
    setErrorMsg,
    saving,
    keypadOpen,
    setKeypadOpen,
    dateSheetOpen,
    setDateSheetOpen,
    accountSheetTarget,
    setAccountSheetTarget,
    attachmentSheetOpen,
    setAttachmentSheetOpen,
    tagSheetOpen,
    setTagSheetOpen,
    splitSheetOpen,
    setSplitSheetOpen,
    splitsDraft,
    setSplitsDraft,
    viewerOpen,
    setViewerOpen,
    confirmDeleteOpen,
    setConfirmDeleteOpen,
    handleToggleTag,
    handleCreateTag,
    handleTypeChange,
    handleSave,
    handleDuplicate,
    handleConfirmDelete,
  };
}
