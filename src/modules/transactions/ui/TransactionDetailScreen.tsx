import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AttachmentPickerSheet,
  BottomSheetModal,
  CategoryStrip,
  DatePickerSheet,
  ImageViewerModal,
  NumericKeypad,
  PickerSheet,
  SegmentedControl,
  SplitEditorSheet,
  TagSelectSheet,
  applyKeypadKey,
  capturePhotoAttachment,
  deleteManagedAttachment,
  formatDayHeader,
  formatLiveAmountDisplay,
  formatMoney,
  formatTime,
  keypadStringToMinor,
  minorToKeypadString,
  pickGalleryAttachment,
  recordDiagnostic,
  resolveAttachmentUri,
  useAppTheme,
  useCurrencyConfig,
  useKeyboardOverlap,
  useUndoStore,
  type KeypadKey,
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

const TYPE_OPTIONS: ReadonlyArray<{ value: TransactionType; label: string }> = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

export function TransactionDetailScreen() {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const rootRef = useRef<ComponentRef<typeof View>>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const keyboardOverlap = useKeyboardOverlap(rootRef);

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
  const [accountId, setAccountId] = useState<string>('');
  const [toAccountId, setToAccountId] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [occurredAt, setOccurredAt] = useState<number>(Date.now());
  const [attachmentUri, setAttachmentUri] = useState<string | null>(null);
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

  const savedAttachmentRef = useRef<string | null>(null);
  const stagedAttachmentRef = useRef<string | null>(null);
  const hadSplitsRef = useRef(false);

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
      setAttachmentUri(tx.attachmentUri ?? null);
      savedAttachmentRef.current = tx.attachmentUri ?? null;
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
      if (stagedAttachmentRef.current) {
        deleteManagedAttachment(stagedAttachmentRef.current);
        stagedAttachmentRef.current = null;
      }
    };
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

  const accountOptions = useMemo(
    () =>
      accounts.map((a) => ({
        id: a.id,
        label: a.name,
        meta: a.type.toUpperCase(),
      })),
    [accounts]
  );

  const handleTypeChange = (nextType: TransactionType) => {
    setType(nextType);
    setCategoryId(null);
    setErrorMsg(null);
    if (nextType === 'transfer' && (!toAccountId || toAccountId === accountId)) {
      const other = accounts.find((a) => a.id !== accountId)?.id ?? null;
      setToAccountId(other);
    }
  };

  const applyStagedAttachment = (nextUri: string) => {
    if (stagedAttachmentRef.current && stagedAttachmentRef.current !== nextUri) {
      deleteManagedAttachment(stagedAttachmentRef.current);
    }
    stagedAttachmentRef.current = nextUri;
    setAttachmentUri(nextUri);
    setErrorMsg(null);
  };

  const handleTakePhoto = async () => {
    const res = await capturePhotoAttachment();
    if (res.status === 'picked') {
      applyStagedAttachment(res.uri);
    } else if (res.status === 'denied') {
      setErrorMsg(res.message);
    }
  };

  const handleChooseGallery = async () => {
    const res = await pickGalleryAttachment();
    if (res.status === 'picked') {
      applyStagedAttachment(res.uri);
    } else if (res.status === 'denied') {
      setErrorMsg(res.message);
    }
  };

  const handleRemovePhoto = () => {
    if (stagedAttachmentRef.current) {
      deleteManagedAttachment(stagedAttachmentRef.current);
      stagedAttachmentRef.current = null;
    }
    setAttachmentUri(null);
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
        attachmentUri,
      });
      if (type === 'transfer') {
        if (hadSplitsRef.current) {
          await saveSplitsForTransaction(id, amountMinor, []);
        }
      } else if (splitsDraft.length >= 2 || hadSplitsRef.current) {
        await saveSplitsForTransaction(id, amountMinor, splitsDraft);
      }
      stagedAttachmentRef.current = null;
      savedAttachmentRef.current = attachmentUri;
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

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]} />
    );
  }

  if (notFound) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
        <View style={[styles.center, { padding: theme.spacing.xl, gap: theme.spacing.md }]}>
          <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
            Entry not found
          </Text>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => router.back()}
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
    type === 'income'
      ? theme.colors.money.income
      : type === 'transfer'
        ? theme.colors.ink.secondary
        : theme.colors.ink.primary;

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <View
        ref={rootRef}
        style={[styles.container, { paddingBottom: keyboardOverlap }]}
      >
        <View
          style={[
            styles.topBar,
            {
              paddingHorizontal: theme.spacing.md,
              backgroundColor: theme.colors.bg.surface,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => router.back()}
            style={[
              styles.barButton,
              { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm },
            ]}
          >
            <MaterialIcons name="arrow-back" size={22} color={theme.colors.ink.primary} />
          </Pressable>

          <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
            Edit entry
          </Text>

          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={handleDuplicate}
            style={[
              styles.barButton,
              { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm },
            ]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Duplicate
            </Text>
          </Pressable>
        </View>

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
              setKeypadOpen((prev) => !prev);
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
              {formatLiveAmountDisplay(amountRaw, currency.symbol, currency.grouping)}
            </Text>
          </Pressable>

          {keypadOpen ? (
            <Animated.View
              entering={FadeIn.duration(150)}
              layout={LinearTransition.duration(180)}
              style={{ gap: theme.spacing.sm }}
            >
              <NumericKeypad
                onKeyPress={(key: KeypadKey) => {
                  setErrorMsg(null);
                  setAmountRaw((prev) => applyKeypadKey(prev, key));
                }}
                onLongBackspace={() => setAmountRaw('')}
              />
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => setKeypadOpen(false)}
                style={[styles.donePadBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Done
                </Text>
              </Pressable>
            </Animated.View>
          ) : null}

          <Animated.View layout={LinearTransition.duration(180)} style={{ gap: theme.spacing.lg }}>
            <SegmentedControl options={TYPE_OPTIONS} value={type} onChange={handleTypeChange} />

            {type !== 'transfer' ? (
              <View style={{ gap: theme.spacing.sm }}>
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                  Category
                </Text>
                {splitsDraft.length >= 2 ? (
                  <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                    {`Split across ${splitsDraft.length} categories · tap Split by category below to edit`}
                  </Text>
                ) : (
                  <CategoryStrip
                    categories={activeCategories}
                    selectedId={categoryId}
                    onSelect={setCategoryId}
                    allowNone
                    noneLabel="Uncategorized"
                  />
                )}
              </View>
            ) : null}

            <View
              style={{
                borderTopWidth: theme.touch.hairline,
                borderBottomWidth: theme.touch.hairline,
                borderColor: theme.colors.border.hairline,
                backgroundColor: theme.colors.bg.surface,
              }}
            >
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => {
                  Keyboard.dismiss();
                  setAccountSheetTarget('from');
                }}
                style={[
                  styles.fieldRow,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.md,
                    borderBottomWidth: theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                  },
                ]}
              >
                <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                  {type === 'transfer' ? 'From account' : 'Account'}
                </Text>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  {selectedAccount?.name ?? 'Select'}
                </Text>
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
                    styles.fieldRow,
                    {
                      minHeight: theme.touch.minTarget,
                      paddingHorizontal: theme.spacing.md,
                      borderBottomWidth: theme.touch.hairline,
                      borderBottomColor: theme.colors.border.hairline,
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
              ) : null}

              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => {
                  Keyboard.dismiss();
                  setDateSheetOpen(true);
                }}
                style={[
                  styles.fieldRow,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.md,
                    borderBottomWidth: theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                  },
                ]}
              >
                <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                  Date
                </Text>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  {`${formatDayHeader(occurredAt)} · ${formatTime(occurredAt)}`}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => {
                  Keyboard.dismiss();
                  setAttachmentSheetOpen(true);
                }}
                style={[
                  styles.fieldRow,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.md,
                    borderBottomWidth: theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                  },
                ]}
              >
                <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                  Photo
                </Text>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  {attachmentUri ? 'Change or remove' : 'Add photo'}
                </Text>
              </Pressable>

              {type !== 'transfer' ? (
                <Pressable
                  accessibilityRole="button"
                  android_ripple={{ color: theme.colors.ripple }}
                  onPress={() => {
                    Keyboard.dismiss();
                    if (keypadStringToMinor(amountRaw) <= 0) {
                      setErrorMsg('Enter an amount before splitting');
                      return;
                    }
                    setSplitSheetOpen(true);
                  }}
                  style={[
                    styles.fieldRow,
                    {
                      minHeight: theme.touch.minTarget,
                      paddingHorizontal: theme.spacing.md,
                      borderBottomWidth: theme.touch.hairline,
                      borderBottomColor: theme.colors.border.hairline,
                    },
                  ]}
                >
                  <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                    Split by category
                  </Text>
                  <Text
                    style={[
                      theme.typography.bodyMedium,
                      { color: theme.colors.accentInk },
                    ]}
                  >
                    {splitsDraft.length >= 2
                      ? `Split (${splitsDraft.length})`
                      : 'Add split'}
                  </Text>
                </Pressable>
              ) : null}

              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => {
                  Keyboard.dismiss();
                  setTagSheetOpen(true);
                }}
                style={[
                  styles.fieldRow,
                  { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.md },
                ]}
              >
                <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                  Tags
                </Text>
                <Text
                  numberOfLines={1}
                  style={[
                    theme.typography.bodyMedium,
                    { color: theme.colors.accentInk, maxWidth: '65%', textAlign: 'right' },
                  ]}
                >
                  {selectedTagNames.length > 0 ? selectedTagNames.join(' ') : 'Add tags'}
                </Text>
              </Pressable>
            </View>

            {attachmentUri ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="View full receipt image"
                onPress={() => setViewerOpen(true)}
                style={[
                  styles.previewWrap,
                  {
                    borderRadius: theme.radius.compact,
                    borderWidth: theme.touch.hairline,
                    borderColor: theme.colors.border.hairline,
                    backgroundColor: theme.colors.bg.surface,
                  },
                ]}
              >
                <Image
                  source={{ uri: resolveAttachmentUri(attachmentUri) ?? attachmentUri }}
                  style={styles.previewImage}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
              </Pressable>
            ) : null}

            <View style={{ gap: theme.spacing.sm }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Note</Text>
              <TextInput
                value={note}
                onChangeText={setNote}
                onFocus={() => {
                  setKeypadOpen(false);
                  setTimeout(() => {
                    scrollRef.current?.scrollToEnd({ animated: true });
                  }, 120);
                }}
                placeholder="Note (optional)"
                placeholderTextColor={theme.colors.ink.muted}
                maxLength={200}
                style={[
                  theme.typography.body,
                  {
                    minHeight: theme.touch.minTarget,
                    paddingHorizontal: theme.spacing.md,
                    borderRadius: theme.radius.compact,
                    backgroundColor: theme.colors.bg.subtle,
                    color: theme.colors.ink.primary,
                  },
                ]}
              />
            </View>

            {errorMsg ? (
              <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
                {errorMsg}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
              onPress={handleSave}
              disabled={saving}
              style={[
                styles.saveBtn,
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

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => setConfirmDeleteOpen(true)}
              style={[styles.deleteBtn, { minHeight: theme.touch.minTarget }]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
                Delete entry
              </Text>
            </Pressable>
          </Animated.View>
        </ScrollView>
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
        onSelect={(nextId) => {
          if (accountSheetTarget === 'to') {
            setToAccountId(nextId);
          } else {
            setAccountId(nextId);
            if (type === 'transfer' && toAccountId === nextId) {
              const other = accounts.find((a) => a.id !== nextId)?.id ?? null;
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

      <ImageViewerModal
        uri={viewerOpen ? attachmentUri : null}
        onClose={() => setViewerOpen(false)}
      />

      <SplitEditorSheet
        visible={splitSheetOpen}
        totalAmountMinor={keypadStringToMinor(amountRaw)}
        categories={activeCategories.map((c) => ({
          id: c.id,
          name: c.name,
          color: c.color,
        }))}
        initialSplits={splitsDraft}
        defaultCategoryId={categoryId}
        onApply={(nextLines) => {
          setSplitsDraft(nextLines);
          setErrorMsg(null);
        }}
        onClearSplit={() => {
          setSplitsDraft([]);
          setErrorMsg(null);
        }}
        onClose={() => setSplitSheetOpen(false)}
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
        onToggle={handleToggleTag}
        onCreateTag={handleCreateTag}
        onClose={() => setTagSheetOpen(false)}
      />

      <BottomSheetModal visible={confirmDeleteOpen} onClose={() => setConfirmDeleteOpen(false)}>
        <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
          <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
            Delete entry
          </Text>
          <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
            This entry will be removed from your ledger and totals.
          </Text>
          <View style={[styles.confirmActions, { gap: theme.spacing.md }]}>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={() => setConfirmDeleteOpen(false)}
              style={[styles.confirmBtn, { minHeight: theme.touch.minTarget }]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
                Cancel
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: theme.colors.ripple }}
              onPress={handleConfirmDelete}
              style={[styles.confirmBtn, { minHeight: theme.touch.minTarget }]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
                Delete
              </Text>
            </Pressable>
          </View>
        </View>
      </BottomSheetModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  barButton: {
    minWidth: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  amountBox: {
    gap: 4,
  },
  donePadBtn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewWrap: {
    width: '100%',
    height: 180,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  saveBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  confirmBtn: {
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
