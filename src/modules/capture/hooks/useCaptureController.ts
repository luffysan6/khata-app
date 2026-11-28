import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Keyboard } from 'react-native';

import {
  applyKeypadKey,
  formatMoney,
  keypadStringToMinor,
  nowMs,
  recordDiagnostic,
  useStagedAttachment,
  type KeypadKey,
} from '@/core';
import type { TransactionType } from '@/modules/transactions';
import {
  loadCaptureContext,
  saveCapturedTransaction,
  type CaptureContextData,
} from '../service';
import { useCaptureStore } from '../store';

export function useCaptureController() {
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; type?: string; reset?: string }>();

  const sessionId = useCaptureStore((s) => s.sessionId);
  const presetType = useCaptureStore((s) => s.presetType);
  const cachedContext = useCaptureStore((s) => s.cachedContext);
  const setCachedContext = useCaptureStore((s) => s.setCachedContext);

  const [ctx, setCtx] = useState<CaptureContextData | null>(() => cachedContext);
  const [amountRaw, setAmountRaw] = useState('');
  const [type, setType] = useState<TransactionType>('expense');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [accountId, setAccountId] = useState<string | null>(
    () => cachedContext?.defaultAccountId ?? null
  );
  const [toAccountId, setToAccountId] = useState<string | null>(
    () => cachedContext?.defaultToAccountId ?? null
  );
  const [note, setNote] = useState('');
  const [occurredAt, setOccurredAt] = useState<number>(() => nowMs());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [noteFocused, setNoteFocused] = useState(false);
  const [dateSheetOpen, setDateSheetOpen] = useState(false);
  const [accountSheetTarget, setAccountSheetTarget] = useState<'from' | 'to' | null>(null);
  const [attachmentSheetOpen, setAttachmentSheetOpen] = useState(false);

  const clearStatus = useCallback(() => setStatusMessage(null), []);
  const attachment = useStagedAttachment({
    onDenied: setStatusMessage,
    onChanged: clearStatus,
  });

  const refreshContext = useCallback(async () => {
    try {
      const loaded = await loadCaptureContext();
      setCtx(loaded);
      setCachedContext(loaded);
      setAccountId((prev) => {
        if (prev && loaded.accounts.some((a) => a.id === prev)) {
          return prev;
        }
        return loaded.defaultAccountsByType[type] ?? loaded.defaultAccountId;
      });
      setToAccountId((prev) =>
        prev && loaded.accounts.some((a) => a.id === prev) ? prev : loaded.defaultToAccountId
      );
    } catch (err: unknown) {
      setStatusMessage(recordDiagnostic('capture.refreshContext', err));
    }
  }, [setCachedContext, type]);

  useFocusEffect(
    useCallback(() => {
      refreshContext();
    }, [refreshContext])
  );

  // Reset form when warm-resume (>30s) or quick-action triggers a new capture session.
  useEffect(() => {
    attachment.resetWithPersisted(null);
    setAmountRaw('');
    setNote('');
    setOccurredAt(nowMs());
    setCategoryId(null);
    setStatusMessage(null);
    const paramType =
      params.type === 'income' || params.type === 'transfer' || params.type === 'expense'
        ? params.type
        : presetType;
    setType(paramType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, presetType, params.type, params.reset]);

  useEffect(() => {
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setNoteFocused(false));
    return () => hideSub.remove();
  }, []);

  const activeCategories = useMemo(() => {
    if (!ctx || type === 'transfer') {
      return [];
    }
    return type === 'income' ? ctx.incomeCategories : ctx.expenseCategories;
  }, [ctx, type]);

  const selectedAccount = useMemo(
    () => ctx?.accounts.find((a) => a.id === accountId) ?? null,
    [ctx, accountId]
  );
  const selectedToAccount = useMemo(
    () => ctx?.accounts.find((a) => a.id === toAccountId) ?? null,
    [ctx, toAccountId]
  );
  const accountOptions = useMemo(
    () =>
      (ctx?.accounts ?? []).map((a) => ({
        id: a.id,
        label: a.name,
        meta: a.type.toUpperCase(),
      })),
    [ctx]
  );

  const handleTypeChange = useCallback(
    (nextType: TransactionType) => {
      setType(nextType);
      setCategoryId(null);
      setStatusMessage(null);
      const nextFromId = ctx?.defaultAccountsByType[nextType] ?? accountId;
      if (nextFromId && nextFromId !== accountId) {
        setAccountId(nextFromId);
      }
      if (nextType === 'transfer' && ctx && (!toAccountId || toAccountId === nextFromId)) {
        const other = ctx.accounts.find((a) => a.id !== nextFromId)?.id ?? null;
        setToAccountId(other);
      }
    },
    [ctx, toAccountId, accountId]
  );

  const handleKeyPress = useCallback((key: KeypadKey) => {
    setStatusMessage(null);
    setAmountRaw((prev) => applyKeypadKey(prev, key));
  }, []);

  const handleLongBackspace = useCallback(() => {
    setStatusMessage(null);
    setAmountRaw('');
  }, []);

  const handleSelectAccount = useCallback(
    (id: string) => {
      if (accountSheetTarget === 'to') {
        setToAccountId(id);
        return;
      }
      setAccountId(id);
      if (type === 'transfer' && toAccountId === id && ctx) {
        const other = ctx.accounts.find((a) => a.id !== id)?.id ?? null;
        setToAccountId(other);
      }
    },
    [accountSheetTarget, type, toAccountId, ctx]
  );

  const handleSave = async () => {
    if (saving || !ctx) {
      return;
    }

    const amountMinor = keypadStringToMinor(amountRaw);
    if (amountMinor <= 0) {
      setStatusMessage('Enter an amount');
      return;
    }

    const resolvedAccountId = accountId ?? ctx.defaultAccountId;
    if (!resolvedAccountId) {
      setStatusMessage('No active account');
      return;
    }

    if (type === 'transfer') {
      if (!toAccountId) {
        setStatusMessage('Select destination account');
        return;
      }
      if (toAccountId === resolvedAccountId) {
        setStatusMessage('Accounts must differ');
        return;
      }
    }

    setSaving(true);
    setStatusMessage(null);

    try {
      await saveCapturedTransaction({
        type,
        amountMinor,
        accountId: resolvedAccountId,
        toAccountId: type === 'transfer' ? toAccountId : null,
        categoryId: type === 'transfer' ? null : categoryId,
        note,
        occurredAt,
        attachmentUri: attachment.attachmentUri,
      });

      attachment.commitStaged();

      if (ctx.stayOpenAfterSave) {
        setAmountRaw('');
        setNote('');
        setCategoryId(null);
        attachment.setAttachmentUri(null);
        setOccurredAt(nowMs());
        setStatusMessage(`Saved ${formatMoney(amountMinor)}`);
        await refreshContext();
        return;
      }

      if (params.from === 'ledger') {
        router.back();
        return;
      }

      BackHandler.exitApp();
    } catch (err: unknown) {
      setStatusMessage(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const openLedger = useCallback(() => {
    Keyboard.dismiss();
    if (params.from === 'ledger') {
      router.back();
    } else {
      router.push('/ledger');
    }
  }, [params.from, router]);

  return {
    amountRaw,
    type,
    categoryId,
    setCategoryId,
    accountId,
    toAccountId,
    note,
    setNote,
    occurredAt,
    setOccurredAt,
    attachment,
    statusMessage,
    saving,
    noteFocused,
    setNoteFocused,
    dateSheetOpen,
    setDateSheetOpen,
    accountSheetTarget,
    setAccountSheetTarget,
    attachmentSheetOpen,
    setAttachmentSheetOpen,
    activeCategories,
    selectedAccount,
    selectedToAccount,
    accountOptions,
    handleTypeChange,
    handleKeyPress,
    handleLongBackspace,
    handleSelectAccount,
    handleSave,
    openLedger,
  };
}
