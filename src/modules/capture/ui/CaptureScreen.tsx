import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  BackHandler,
  Keyboard,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AttachmentPickerSheet,
  CategoryStrip,
  DatePickerSheet,
  NumericKeypad,
  PickerSheet,
  SegmentedControl,
  applyKeypadKey,
  capturePhotoAttachment,
  deleteManagedAttachment,
  formatDayHeader,
  formatLiveAmountDisplay,
  formatMoney,
  formatTime,
  keypadStringToMinor,
  nowMs,
  pickGalleryAttachment,
  recordDiagnostic,
  resolveAttachmentUri,
  useAppTheme,
  useCurrencyConfig,
  useKeyboardOverlap,
  type KeypadKey,
} from '@/core';
import { NotificationPermissionBanner } from '@/modules/notification';
import type { TransactionType } from '@/modules/transactions';
import {
  loadCaptureContext,
  saveCapturedTransaction,
  type CaptureContextData,
} from '../service';
import { useCaptureStore } from '../store';

const TYPE_OPTIONS: ReadonlyArray<{ value: TransactionType; label: string }> = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

export function CaptureScreen() {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();
  const router = useRouter();
  const params = useLocalSearchParams<{ from?: string; type?: string }>();
  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const keyboardOverlap = useKeyboardOverlap(rootRef);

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
  const [attachmentUri, setAttachmentUri] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [noteFocused, setNoteFocused] = useState(false);
  const [dateSheetOpen, setDateSheetOpen] = useState(false);
  const [accountSheetTarget, setAccountSheetTarget] = useState<'from' | 'to' | null>(null);
  const [attachmentSheetOpen, setAttachmentSheetOpen] = useState(false);

  const unpersistedUriRef = useRef<string | null>(null);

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
    if (unpersistedUriRef.current) {
      deleteManagedAttachment(unpersistedUriRef.current);
      unpersistedUriRef.current = null;
    }
    setAmountRaw('');
    setNote('');
    setOccurredAt(nowMs());
    setCategoryId(null);
    setAttachmentUri(null);
    setStatusMessage(null);
    const paramType =
      params.type === 'income' || params.type === 'transfer' || params.type === 'expense'
        ? params.type
        : presetType;
    setType(paramType);
  }, [sessionId, presetType, params.type]);

  useEffect(() => {
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setNoteFocused(false));
    return () => {
      hideSub.remove();
    };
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

  const applyPickedAttachment = (nextUri: string) => {
    if (unpersistedUriRef.current && unpersistedUriRef.current !== nextUri) {
      deleteManagedAttachment(unpersistedUriRef.current);
    }
    unpersistedUriRef.current = nextUri;
    setAttachmentUri(nextUri);
    setStatusMessage(null);
  };

  const handleTakePhoto = async () => {
    const res = await capturePhotoAttachment();
    if (res.status === 'picked') {
      applyPickedAttachment(res.uri);
    } else if (res.status === 'denied') {
      setStatusMessage(res.message);
    }
  };

  const handleChooseGallery = async () => {
    const res = await pickGalleryAttachment();
    if (res.status === 'picked') {
      applyPickedAttachment(res.uri);
    } else if (res.status === 'denied') {
      setStatusMessage(res.message);
    }
  };

  const handleRemovePhoto = () => {
    if (unpersistedUriRef.current) {
      deleteManagedAttachment(unpersistedUriRef.current);
      unpersistedUriRef.current = null;
    }
    setAttachmentUri(null);
  };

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
        attachmentUri,
      });

      unpersistedUriRef.current = null;

      if (ctx.stayOpenAfterSave) {
        setAmountRaw('');
        setNote('');
        setCategoryId(null);
        setAttachmentUri(null);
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

  const amountColor =
    type === 'income'
      ? theme.colors.money.income
      : type === 'transfer'
        ? theme.colors.ink.secondary
        : theme.colors.ink.primary;

  const formattedAmount = formatLiveAmountDisplay(amountRaw, currency.symbol, currency.grouping);
  const amountFontSize =
    formattedAmount.length > 13 ? 32 : formattedAmount.length > 10 ? 36 : theme.typography.display.fontSize;

  const accountOptions = useMemo(
    () =>
      (ctx?.accounts ?? []).map((a) => ({
        id: a.id,
        label: a.name,
        meta: a.type.toUpperCase(),
      })),
    [ctx]
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <View
        ref={rootRef}
        style={[styles.container, { paddingBottom: keyboardOverlap }]}
      >
        <View
          style={[
            styles.topBar,
            { paddingHorizontal: theme.spacing.lg, paddingTop: theme.spacing.xs },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change date"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => {
              Keyboard.dismiss();
              setDateSheetOpen(true);
            }}
            style={[
              styles.topAction,
              {
                minHeight: theme.touch.minTarget,
                paddingHorizontal: theme.spacing.sm,
                borderRadius: theme.radius.compact,
              },
            ]}
          >
            <MaterialIcons name="calendar-today" size={16} color={theme.colors.ink.secondary} />
            <Text
              style={[
                theme.typography.meta,
                { color: theme.colors.ink.secondary, marginLeft: theme.spacing.xs },
              ]}
            >
              {`${formatDayHeader(occurredAt)} · ${formatTime(occurredAt)}`}
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open ledger"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => {
              Keyboard.dismiss();
              if (params.from === 'ledger') {
                router.back();
              } else {
                router.push('/ledger');
              }
            }}
            style={[
              styles.topAction,
              {
                minHeight: theme.touch.minTarget,
                paddingHorizontal: theme.spacing.sm,
                borderRadius: theme.radius.compact,
              },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Ledger
            </Text>
          </Pressable>
        </View>

        <NotificationPermissionBanner />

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
            {statusMessage ? (
              <Text
                style={[
                  theme.typography.meta,
                  {
                    color: statusMessage.startsWith('Saved')
                      ? theme.colors.money.income
                      : theme.colors.money.danger,
                    textAlign: 'right',
                  },
                ]}
              >
                {statusMessage}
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
          <SegmentedControl options={TYPE_OPTIONS} value={type} onChange={handleTypeChange} />

          {type !== 'transfer' ? (
            <View style={styles.categoryWrap}>
              <CategoryStrip
                categories={activeCategories}
                selectedId={categoryId}
                onSelect={setCategoryId}
                allowNone
                noneLabel="Uncategorized"
              />
            </View>
          ) : null}

          <View
            style={[
              styles.accountRow,
              {
                borderTopWidth: theme.touch.hairline,
                borderBottomWidth: theme.touch.hairline,
                borderColor: theme.colors.border.hairline,
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => {
                Keyboard.dismiss();
                setAccountSheetTarget('from');
              }}
              style={[
                styles.accountButton,
                { minHeight: theme.touch.minTarget, paddingRight: theme.spacing.sm },
              ]}
            >
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                {type === 'transfer' ? 'From' : 'Account'}
              </Text>
              <View style={[styles.accountValueRow, { gap: theme.spacing.xs }]}>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  {selectedAccount?.name ?? 'Select'}
                </Text>
                <MaterialIcons name="chevron-right" size={18} color={theme.colors.ink.muted} />
              </View>
            </Pressable>

            {type === 'transfer' ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => {
                  Keyboard.dismiss();
                  setAccountSheetTarget('to');
                }}
                style={[
                  styles.accountButton,
                  {
                    minHeight: theme.touch.minTarget,
                    borderLeftWidth: theme.touch.hairline,
                    borderLeftColor: theme.colors.border.hairline,
                    paddingLeft: theme.spacing.md,
                    paddingRight: theme.spacing.xs,
                  },
                ]}
              >
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>To</Text>
                <View style={[styles.accountValueRow, { gap: theme.spacing.xs }]}>
                  <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                    {selectedToAccount?.name ?? 'Select'}
                  </Text>
                  <MaterialIcons name="chevron-right" size={18} color={theme.colors.ink.muted} />
                </View>
              </Pressable>
            ) : null}
          </View>

          <View style={[styles.noteRow, { gap: theme.spacing.sm }]}>
            <TextInput
              value={note}
              onChangeText={setNote}
              onFocus={() => setNoteFocused(true)}
              onBlur={() => setNoteFocused(false)}
              placeholder="Note (optional)"
              placeholderTextColor={theme.colors.ink.muted}
              returnKeyType="done"
              onSubmitEditing={() => {
                setNoteFocused(false);
                Keyboard.dismiss();
              }}
              maxLength={200}
              style={[
                theme.typography.body,
                styles.noteInput,
                {
                  minHeight: theme.touch.minTarget,
                  paddingHorizontal: theme.spacing.md,
                  borderRadius: theme.radius.compact,
                  borderWidth: theme.touch.hairline,
                  borderColor: theme.colors.border.hairline,
                  backgroundColor: theme.colors.bg.surface,
                  color: theme.colors.ink.primary,
                },
              ]}
            />

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Attach photo or receipt"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => {
                Keyboard.dismiss();
                setAttachmentSheetOpen(true);
              }}
              style={[
                styles.photoButton,
                {
                  minWidth: theme.touch.minTarget,
                  minHeight: theme.touch.minTarget,
                  borderRadius: theme.radius.compact,
                  backgroundColor: theme.colors.bg.surface,
                  borderWidth: attachmentUri ? 1.5 : theme.touch.hairline,
                  borderColor: attachmentUri
                    ? theme.colors.border.strong
                    : theme.colors.border.hairline,
                },
              ]}
            >
              {attachmentUri ? (
                <Image
                  source={{ uri: resolveAttachmentUri(attachmentUri) ?? attachmentUri }}
                  style={[styles.photoThumb, { borderRadius: theme.radius.compact }]}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
              ) : (
                <MaterialIcons
                  name="add-a-photo"
                  size={20}
                  color={theme.colors.ink.secondary}
                />
              )}
            </Pressable>
          </View>

          {!noteFocused ? (
            <NumericKeypad
              onKeyPress={handleKeyPress}
              onLongBackspace={handleLongBackspace}
            />
          ) : null}

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save transaction"
            android_ripple={{ color: theme.colors.rippleOnAccent }}
            onPress={handleSave}
            disabled={saving}
            style={[
              styles.saveButton,
              {
                minHeight: 52,
                borderRadius: theme.radius.control,
                backgroundColor: theme.colors.accent,
                opacity: saving ? 0.7 : 1,
              },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
              {saving ? 'Saving' : 'Save'}
            </Text>
          </Pressable>
        </View>
      </View>

      <DatePickerSheet
        visible={dateSheetOpen}
        valueMs={occurredAt}
        onSelect={setOccurredAt}
        onClose={() => setDateSheetOpen(false)}
      />

      <PickerSheet
        visible={accountSheetTarget !== null}
        title={accountSheetTarget === 'to' ? 'To account' : 'Account'}
        options={accountOptions}
        selectedId={accountSheetTarget === 'to' ? toAccountId : accountId}
        onSelect={(id) => {
          if (accountSheetTarget === 'to') {
            setToAccountId(id);
          } else {
            setAccountId(id);
            if (type === 'transfer' && toAccountId === id && ctx) {
              const other = ctx.accounts.find((a) => a.id !== id)?.id ?? null;
              setToAccountId(other);
            }
          }
        }}
        onClose={() => setAccountSheetTarget(null)}
      />

      <AttachmentPickerSheet
        visible={attachmentSheetOpen}
        hasExisting={attachmentUri !== null}
        onTakePhoto={handleTakePhoto}
        onChooseGallery={handleChooseGallery}
        onRemove={handleRemovePhoto}
        onClose={() => setAttachmentSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  topAction: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountSection: {
    flex: 1,
    minHeight: 64,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  statusSlot: {
    height: 18,
    justifyContent: 'center',
    width: '100%',
  },
  bottomZone: {
    width: '100%',
  },
  categoryWrap: {
    minHeight: 40,
    justifyContent: 'center',
  },
  accountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  accountButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  accountValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  noteInput: {
    flex: 1,
  },
  photoButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoThumb: {
    width: 40,
    height: 40,
  },
  saveButton: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
