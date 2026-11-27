import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BottomSheetModal,
  CategoryStrip,
  DatePickerSheet,
  PickerSheet,
  SegmentedControl,
  UndoBanner,
  eventBus,
  formatDayHeader,
  formatMoney,
  minorToKeypadString,
  nowMs,
  parseMoneyInputToMinor,
  recordDiagnostic,
  useAppTheme,
  useCurrencyConfig,
  useUndoStore,
} from '@/core';
import { getActiveAccounts, type AccountRow } from '@/modules/accounts';
import { getActiveCategories, type CategoryRow } from '@/modules/categories';
import type { TransactionType } from '@/modules/transactions';
import type { RecurringInterval, RecurringMode, RecurringRuleListItem } from '../schema';
import {
  createRecurringRule,
  deleteRecurringRule,
  getRecurringRulesList,
  materializeDueRecurringRules,
  recordDueReminder,
  restoreRecurringRule,
  skipDueReminder,
  updateRecurringRule,
} from '../service';

const TYPE_OPTIONS: ReadonlyArray<{ value: TransactionType; label: string }> = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
  { value: 'transfer', label: 'Transfer' },
];

const INTERVAL_OPTIONS: ReadonlyArray<{ value: RecurringInterval; label: string }> = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

const MODE_OPTIONS: ReadonlyArray<{ value: RecurringMode; label: string }> = [
  { value: 'auto_post', label: 'Auto-post' },
  { value: 'remind_only', label: 'Remind only' },
];

const INTERVAL_LABELS: Record<RecurringInterval, string> = {
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

const RecurringRuleRowView = memo(function RecurringRuleRowView({
  item,
  onPress,
}: {
  item: RecurringRuleListItem;
  onPress: (item: RecurringRuleListItem) => void;
}) {
  const theme = useAppTheme();

  const title =
    item.type === 'transfer'
      ? `${item.accountName} to ${item.toAccountName ?? 'Account'}`
      : (item.categoryName ?? 'Uncategorized');

  const dotColor =
    item.type === 'transfer'
      ? theme.colors.ink.muted
      : (item.categoryColor ?? theme.colors.ink.muted);

  const amountColor =
    !item.active
      ? theme.colors.ink.muted
      : item.type === 'income'
        ? theme.colors.money.income
        : item.type === 'transfer'
          ? theme.colors.ink.secondary
          : theme.colors.money.expense;

  const metaParts = [
    INTERVAL_LABELS[item.interval],
    `Next ${formatDayHeader(item.nextDue)}`,
    item.mode === 'auto_post' ? 'Auto-post' : 'Remind',
  ];
  if (!item.active) {
    metaParts.push('Paused');
  }

  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: theme.colors.ripple }}
      onPress={() => onPress(item)}
      style={[
        styles.row,
        {
          minHeight: 68,
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
          gap: theme.spacing.md,
        },
      ]}
    >
      <View style={[styles.dot, { backgroundColor: dotColor }]} />
      <View style={styles.rowMiddle}>
        <Text
          numberOfLines={1}
          style={[
            theme.typography.bodyMedium,
            { color: item.active ? theme.colors.ink.primary : theme.colors.ink.muted },
          ]}
        >
          {title}
        </Text>
        {item.note ? (
          <Text
            numberOfLines={1}
            ellipsizeMode="tail"
            style={[theme.typography.body, { color: theme.colors.ink.secondary }]}
          >
            {item.note}
          </Text>
        ) : null}
        <Text
          numberOfLines={1}
          style={[theme.typography.meta, { color: theme.colors.ink.muted, marginTop: theme.spacing.xs }]}
        >
          {metaParts.join(' · ')}
        </Text>
      </View>

      <Text
        style={[
          theme.typography.bodyMedium,
          theme.typography.amountTabular,
          { color: amountColor, textAlign: 'right' },
        ]}
      >
        {formatMoney(item.amountMinor, { showSign: item.type === 'income' })}
      </Text>
    </Pressable>
  );
});

export function RecurringScreen() {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();
  const router = useRouter();

  const [dueReminders, setDueReminders] = useState<RecurringRuleListItem[]>([]);
  const [rules, setRules] = useState<RecurringRuleListItem[]>([]);
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [expenseCategories, setExpenseCategories] = useState<CategoryRow[]>([]);
  const [incomeCategories, setIncomeCategories] = useState<CategoryRow[]>([]);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formType, setFormType] = useState<TransactionType>('expense');
  const [formAmount, setFormAmount] = useState('');
  const [formCategoryId, setFormCategoryId] = useState<string | null>(null);
  const [formAccountId, setFormAccountId] = useState<string>('');
  const [formToAccountId, setFormToAccountId] = useState<string | null>(null);
  const [formNote, setFormNote] = useState('');
  const [formInterval, setFormInterval] = useState<RecurringInterval>('monthly');
  const [formMode, setFormMode] = useState<RecurringMode>('remind_only');
  const [formNextDue, setFormNextDue] = useState<number>(() => nowMs());
  const [formActive, setFormActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [dateSheetOpen, setDateSheetOpen] = useState(false);
  const [accountSheetTarget, setAccountSheetTarget] = useState<'from' | 'to' | null>(null);

  const loadAll = useCallback(async () => {
    await materializeDueRecurringRules();
    const [listData, accs, expCats, incCats] = await Promise.all([
      getRecurringRulesList(),
      getActiveAccounts(),
      getActiveCategories('expense'),
      getActiveCategories('income'),
    ]);
    setDueReminders(listData.dueReminders);
    setRules(listData.rules);
    setAccounts(accs);
    setExpenseCategories(expCats);
    setIncomeCategories(incCats);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll().catch(() => undefined);
    }, [loadAll])
  );

  useEffect(() => {
    const unsub = eventBus.on('account.updated', () => {
      loadAll().catch(() => undefined);
    });
    return unsub;
  }, [loadAll]);

  const openCreate = () => {
    const defaultAcc = accounts[0]?.id ?? '';
    const secondAcc = accounts.find((a) => a.id !== defaultAcc)?.id ?? null;
    setEditingId(null);
    setFormType('expense');
    setFormAmount('');
    setFormCategoryId(expenseCategories[0]?.id ?? null);
    setFormAccountId(defaultAcc);
    setFormToAccountId(secondAcc);
    setFormNote('');
    setFormInterval('monthly');
    setFormMode('remind_only');
    setFormNextDue(nowMs());
    setFormActive(true);
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = useCallback((item: RecurringRuleListItem) => {
    setEditingId(item.id);
    setFormType(item.type);
    setFormAmount(minorToKeypadString(item.amountMinor));
    setFormCategoryId(item.categoryId);
    setFormAccountId(item.accountId);
    setFormToAccountId(item.toAccountId);
    setFormNote(item.note);
    setFormInterval(item.interval);
    setFormMode(item.mode);
    setFormNextDue(item.nextDue);
    setFormActive(item.active);
    setFormError(null);
    setSheetOpen(true);
  }, []);

  const handleSave = async () => {
    if (saving) {
      return;
    }

    const amountMinor = parseMoneyInputToMinor(formAmount);
    if (!amountMinor || amountMinor <= 0) {
      setFormError('Enter an amount greater than zero');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        type: formType,
        amountMinor,
        accountId: formAccountId,
        toAccountId: formType === 'transfer' ? formToAccountId : null,
        categoryId: formType === 'transfer' ? null : formCategoryId,
        note: formNote,
        interval: formInterval,
        nextDue: formNextDue,
        mode: formMode,
        active: formActive,
      };
      if (editingId) {
        await updateRecurringRule(editingId, payload);
      } else {
        await createRecurringRule(payload);
      }
      setSheetOpen(false);
      await loadAll();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not save rule');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editingId) {
      return;
    }
    const targetId = editingId;
    try {
      const deleted = await deleteRecurringRule(targetId);
      setSheetOpen(false);
      await loadAll();
      if (deleted) {
        useUndoStore.getState().showUndo('Rule deleted', async () => {
          await restoreRecurringRule(targetId);
          await loadAll();
        });
      }
    } catch (err: unknown) {
      setFormError(recordDiagnostic('recurring.delete', err));
    }
  };

  const handleRecordDue = async (id: string) => {
    await recordDueReminder(id);
    await loadAll();
  };

  const handleSkipDue = async (id: string) => {
    await skipDueReminder(id);
    await loadAll();
  };

  const activeCategories = useMemo(
    () => (formType === 'income' ? incomeCategories : formType === 'expense' ? expenseCategories : []),
    [formType, incomeCategories, expenseCategories]
  );

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === formAccountId) ?? null,
    [accounts, formAccountId]
  );
  const selectedToAccount = useMemo(
    () => accounts.find((a) => a.id === formToAccountId) ?? null,
    [accounts, formToAccountId]
  );
  const accountOptions = useMemo(
    () => accounts.map((a) => ({ id: a.id, label: a.name, meta: a.type.toUpperCase() })),
    [accounts]
  );

  const renderItem = useCallback(
    ({ item }: { item: RecurringRuleListItem }) => (
      <RecurringRuleRowView item={item} onPress={openEdit} />
    ),
    [openEdit]
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}>
      <View
        style={[
          styles.header,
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
          style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
        >
          <MaterialIcons name="arrow-back" size={22} color={theme.colors.ink.primary} />
        </Pressable>

        <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
          Recurring
        </Text>

        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={openCreate}
          style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
            Add
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.caveatStrip,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.colors.bg.subtle,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
          Android limits background timers: auto-post rules run when the app opens or you log from the shade. Reminders use scheduled notifications.
        </Text>
      </View>

      {dueReminders.length > 0 ? (
        <View
          style={{
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          }}
        >
          <View
            style={{
              paddingHorizontal: theme.spacing.lg,
              paddingVertical: theme.spacing.sm,
              backgroundColor: theme.colors.bg.canvas,
              borderBottomWidth: theme.touch.hairline,
              borderBottomColor: theme.colors.border.hairline,
            }}
          >
            <Text style={[theme.typography.meta, { color: theme.colors.money.warning }]}>
              Due now
            </Text>
          </View>
          {dueReminders.map((due, idx) => (
            <View
              key={due.id}
              style={[
                styles.dueRow,
                {
                  minHeight: 60,
                  paddingHorizontal: theme.spacing.lg,
                  paddingVertical: theme.spacing.md,
                  backgroundColor: theme.colors.bg.surface,
                  borderBottomWidth:
                    idx === dueReminders.length - 1 ? 0 : theme.touch.hairline,
                  borderBottomColor: theme.colors.border.hairline,
                },
              ]}
            >
              <View style={styles.rowMiddle}>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  {due.note || due.categoryName || 'Recurring entry'}
                </Text>
                <Text
                  style={[
                    theme.typography.meta,
                    theme.typography.amountTabular,
                    { color: theme.colors.ink.muted, marginTop: theme.spacing.xs },
                  ]}
                >
                  {`${formatMoney(due.amountMinor)} · ${formatDayHeader(due.nextDue)}`}
                </Text>
              </View>
              <View style={[styles.dueActions, { gap: theme.spacing.sm }]}>
                <Pressable
                  accessibilityRole="button"
                  android_ripple={{ color: theme.colors.ripple }}
                  onPress={() => handleSkipDue(due.id)}
                  style={[styles.barBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
                >
                  <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                    Skip
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  android_ripple={{ color: theme.colors.ripple }}
                  onPress={() => handleRecordDue(due.id)}
                  style={[styles.barBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
                >
                  <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                    Record
                  </Text>
                </Pressable>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      <View style={styles.listWrap}>
        <FlashList
          data={rules}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 32 }}
          ListEmptyComponent={
            <View style={[styles.empty, { padding: theme.spacing.xxl, gap: theme.spacing.md }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                No recurring rules yet
              </Text>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={openCreate}
                style={[styles.barBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.lg }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Add rule
                </Text>
              </Pressable>
            </View>
          }
        />
      </View>

      <BottomSheetModal visible={sheetOpen} onClose={() => setSheetOpen(false)} maxHeightPercent="88%">
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
            <View style={styles.sheetHeader}>
              <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
                {editingId ? 'Edit rule' : 'New recurring rule'}
              </Text>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => setSheetOpen(false)}
                style={[styles.barBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Close
                </Text>
              </Pressable>
            </View>

            <SegmentedControl
              options={TYPE_OPTIONS}
              value={formType}
              onChange={(nextType) => {
                setFormType(nextType);
                setFormCategoryId(null);
                if (
                  nextType === 'transfer' &&
                  (!formToAccountId || formToAccountId === formAccountId)
                ) {
                  setFormToAccountId(
                    accounts.find((a) => a.id !== formAccountId)?.id ?? null
                  );
                }
              }}
            />

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                {`Amount (${currency.symbol.trim()})`}
              </Text>
              <TextInput
                value={formAmount}
                onChangeText={setFormAmount}
                placeholder="12000"
                placeholderTextColor={theme.colors.ink.muted}
                keyboardType="numeric"
                style={[
                  theme.typography.body,
                  theme.typography.amountTabular,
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

            {formType !== 'transfer' ? (
              <View style={{ gap: theme.spacing.xs }}>
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                  Category
                </Text>
                <CategoryStrip
                  categories={activeCategories}
                  selectedId={formCategoryId}
                  onSelect={setFormCategoryId}
                  allowNone
                  noneLabel="Uncategorized"
                />
              </View>
            ) : null}

            <View
              style={{
                borderTopWidth: theme.touch.hairline,
                borderBottomWidth: theme.touch.hairline,
                borderColor: theme.colors.border.hairline,
              }}
            >
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => setAccountSheetTarget('from')}
                style={[
                  styles.fieldRow,
                  {
                    minHeight: theme.touch.minTarget,
                    borderBottomWidth: theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                  },
                ]}
              >
                <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                  {formType === 'transfer' ? 'From account' : 'Account'}
                </Text>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  {selectedAccount?.name ?? 'Select'}
                </Text>
              </Pressable>

              {formType === 'transfer' ? (
                <Pressable
                  accessibilityRole="button"
                  android_ripple={{ color: theme.colors.ripple }}
                  onPress={() => setAccountSheetTarget('to')}
                  style={[
                    styles.fieldRow,
                    {
                      minHeight: theme.touch.minTarget,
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
                onPress={() => setDateSheetOpen(true)}
                style={[styles.fieldRow, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                  Next due
                </Text>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  {formatDayHeader(formNextDue)}
                </Text>
              </Pressable>
            </View>

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                Interval
              </Text>
              <SegmentedControl
                options={INTERVAL_OPTIONS}
                value={formInterval}
                onChange={setFormInterval}
              />
            </View>

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                Behavior
              </Text>
              <SegmentedControl
                options={MODE_OPTIONS}
                value={formMode}
                onChange={setFormMode}
              />
            </View>

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Note</Text>
              <TextInput
                value={formNote}
                onChangeText={setFormNote}
                placeholder="Rent, broadband, SIP..."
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

            {editingId ? (
              <View style={[styles.fieldRow, { minHeight: theme.touch.minTarget }]}>
                <Text style={[theme.typography.body, { color: theme.colors.ink.primary }]}>
                  Active
                </Text>
                <Switch
                  value={formActive}
                  onValueChange={setFormActive}
                  trackColor={{ false: theme.colors.bg.subtle, true: theme.colors.accent }}
                  thumbColor={theme.colors.bg.surface}
                />
              </View>
            ) : null}

            {formError ? (
              <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
                {formError}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
              onPress={handleSave}
              disabled={saving}
              style={[
                styles.primaryBtn,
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

            {editingId ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={handleDelete}
                style={[styles.deleteBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.money.danger }]}>
                  Delete rule
                </Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </BottomSheetModal>

      <DatePickerSheet
        visible={dateSheetOpen}
        valueMs={formNextDue}
        onSelect={setFormNextDue}
        onClose={() => setDateSheetOpen(false)}
      />

      <PickerSheet
        visible={accountSheetTarget !== null}
        title={accountSheetTarget === 'to' ? 'To account' : 'Account'}
        options={accountOptions}
        selectedId={accountSheetTarget === 'to' ? formToAccountId : formAccountId}
        onSelect={(nextId) => {
          if (accountSheetTarget === 'to') {
            setFormToAccountId(nextId);
          } else {
            setFormAccountId(nextId);
            if (formType === 'transfer' && formToAccountId === nextId) {
              setFormToAccountId(accounts.find((a) => a.id !== nextId)?.id ?? null);
            }
          }
        }}
        onClose={() => setAccountSheetTarget(null)}
      />
      <UndoBanner bottomOffset={16} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
  },
  barBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  caveatStrip: {
    width: '100%',
  },
  dueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  dueActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listWrap: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  rowMiddle: {
    flex: 1,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
