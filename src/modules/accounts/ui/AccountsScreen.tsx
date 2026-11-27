import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { memo, useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BottomSheetModal,
  SegmentedControl,
  eventBus,
  formatMoney,
  minorToKeypadString,
  parseMoneyInputToMinor,
  useAppTheme,
  useCurrencyConfig,
} from '@/core';
import type { AccountType, AccountWithBalance } from '../schema';
import {
  createAccount,
  getAccountsWithBalances,
  setAccountArchived,
  updateAccount,
} from '../service';

const ACCOUNT_TYPE_OPTIONS: ReadonlyArray<{ value: AccountType; label: string }> = [
  { value: 'cash', label: 'Cash' },
  { value: 'upi', label: 'UPI' },
  { value: 'bank', label: 'Bank' },
  { value: 'card', label: 'Card' },
];

const TYPE_LABELS: Record<AccountType, string> = {
  cash: 'Cash',
  upi: 'UPI',
  bank: 'Bank',
  card: 'Card',
};

const AccountListRow = memo(function AccountListRow({
  item,
  onOpenLedger,
  onEdit,
}: {
  item: AccountWithBalance;
  onOpenLedger: (id: string) => void;
  onEdit: (acc: AccountWithBalance) => void;
}) {
  const theme = useAppTheme();

  const meta = item.archived
    ? `${TYPE_LABELS[item.type]} · Archived`
    : TYPE_LABELS[item.type];

  const balanceColor =
    item.balanceMinor < 0
      ? theme.colors.money.danger
      : item.archived
        ? theme.colors.ink.muted
        : theme.colors.ink.primary;

  return (
    <View
      style={[
        styles.row,
        {
          minHeight: 60,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        android_ripple={{ color: theme.colors.ripple }}
        onPress={() => onOpenLedger(item.id)}
        style={[
          styles.rowMain,
          {
            minHeight: 60,
            paddingLeft: theme.spacing.lg,
            paddingRight: theme.spacing.sm,
            paddingVertical: theme.spacing.md,
          },
        ]}
      >
        <View style={styles.rowLeft}>
          <Text
            numberOfLines={1}
            style={[
              theme.typography.bodyMedium,
              {
                color: item.archived
                  ? theme.colors.ink.muted
                  : theme.colors.ink.primary,
              },
            ]}
          >
            {item.name}
          </Text>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted, marginTop: theme.spacing.xs }]}>
            {meta}
          </Text>
        </View>

        <Text
          style={[
            theme.typography.bodyMedium,
            theme.typography.amountTabular,
            { color: balanceColor, textAlign: 'right' },
          ]}
        >
          {formatMoney(item.balanceMinor)}
        </Text>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Edit ${item.name}`}
        android_ripple={{ color: theme.colors.ripple }}
        onPress={() => onEdit(item)}
        style={[styles.editBtn, { minWidth: theme.touch.minTarget, minHeight: 60 }]}
      >
        <MaterialIcons name="more-vert" size={20} color={theme.colors.ink.muted} />
      </Pressable>
    </View>
  );
});

export function AccountsScreen() {
  const theme = useAppTheme();
  const currency = useCurrencyConfig();
  const router = useRouter();

  const [accounts, setAccounts] = useState<AccountWithBalance[]>([]);
  const [totalMinor, setTotalMinor] = useState(0);
  const [showArchived, setShowArchived] = useState(false);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountWithBalance | null>(null);
  const [formName, setFormName] = useState('');
  const [formType, setFormType] = useState<AccountType>('bank');
  const [formOpening, setFormOpening] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const res = await getAccountsWithBalances(showArchived);
    setAccounts(res.accounts);
    setTotalMinor(res.totalActiveMinor);
  }, [showArchived]);

  useFocusEffect(
    useCallback(() => {
      loadData().catch(() => undefined);
    }, [loadData])
  );

  useEffect(() => {
    const unsubs = [
      eventBus.on('account.updated', () => {
        loadData().catch(() => undefined);
      }),
      eventBus.on('transaction.created', () => {
        loadData().catch(() => undefined);
      }),
      eventBus.on('transaction.updated', () => {
        loadData().catch(() => undefined);
      }),
      eventBus.on('transaction.deleted', () => {
        loadData().catch(() => undefined);
      }),
    ];
    return () => {
      for (const unsub of unsubs) {
        unsub();
      }
    };
  }, [loadData]);

  const openCreate = () => {
    setEditingAccount(null);
    setFormName('');
    setFormType('bank');
    setFormOpening('');
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = useCallback((acc: AccountWithBalance) => {
    setEditingAccount(acc);
    setFormName(acc.name);
    setFormType(acc.type);
    setFormOpening(
      acc.openingBalanceMinor === 0
        ? ''
        : acc.openingBalanceMinor < 0
          ? `-${minorToKeypadString(Math.abs(acc.openingBalanceMinor))}`
          : minorToKeypadString(acc.openingBalanceMinor)
    );
    setFormError(null);
    setSheetOpen(true);
  }, []);

  const handleOpenLedger = useCallback(
    (id: string) => {
      router.push({ pathname: '/ledger', params: { accountId: id } });
    },
    [router]
  );

  const handleSave = async () => {
    if (saving) {
      return;
    }

    const trimmedOpening = formOpening.trim();
    let openingMinor = 0;
    if (trimmedOpening.length > 0) {
      const isNegative = trimmedOpening.startsWith('-');
      const unsigned = isNegative ? trimmedOpening.slice(1) : trimmedOpening;
      const parsed = parseMoneyInputToMinor(unsigned);
      if (parsed === null) {
        setFormError('Enter a valid opening balance');
        return;
      }
      openingMinor = isNegative ? -parsed : parsed;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (editingAccount) {
        await updateAccount(editingAccount.id, {
          name: formName,
          type: formType,
          openingBalanceMinor: openingMinor,
        });
      } else {
        await createAccount({
          name: formName,
          type: formType,
          openingBalanceMinor: openingMinor,
        });
      }
      setSheetOpen(false);
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not save account');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!editingAccount) {
      return;
    }
    await setAccountArchived(editingAccount.id, !editingAccount.archived);
    setSheetOpen(false);
  };

  const renderItem = useCallback(
    ({ item }: { item: AccountWithBalance }) => (
      <AccountListRow
        item={item}
        onOpenLedger={handleOpenLedger}
        onEdit={openEdit}
      />
    ),
    [handleOpenLedger, openEdit]
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: theme.spacing.lg,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
          Accounts
        </Text>
        <View style={[styles.headerActions, { gap: theme.spacing.sm }]}>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() =>
              router.push({ pathname: '/capture', params: { from: 'ledger', type: 'transfer' } })
            }
            style={[styles.textBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.secondary }]}>
              Transfer
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={openCreate}
            style={[styles.textBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
          >
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
              Add
            </Text>
          </Pressable>
        </View>
      </View>

      <View
        style={[
          styles.summaryStrip,
          {
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
          },
        ]}
      >
        <View>
          <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
            Total balance
          </Text>
          <Text
            style={[
              theme.typography.title,
              theme.typography.amountTabular,
              {
                color:
                  totalMinor < 0 ? theme.colors.money.danger : theme.colors.ink.primary,
                marginTop: theme.spacing.xs,
              },
            ]}
          >
            {formatMoney(totalMinor)}
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={() => setShowArchived((prev) => !prev)}
          style={[styles.textBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.ink.secondary }]}>
            {showArchived ? 'Hide archived' : 'Show archived'}
          </Text>
        </Pressable>
      </View>

      <View style={styles.listWrap}>
        <FlashList
          data={accounts}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          contentContainerStyle={{ paddingBottom: 96 }}
          ListEmptyComponent={
            <View style={[styles.empty, { padding: theme.spacing.xxl, gap: theme.spacing.md }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                No accounts yet
              </Text>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={openCreate}
                style={[styles.textBtn, { minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.lg }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Add account
                </Text>
              </Pressable>
            </View>
          }
        />
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add entry"
        android_ripple={{ color: 'rgba(255,255,255,0.2)' }}
        onPress={() => router.push('/capture?from=ledger')}
        style={[
          styles.fab,
          {
            right: theme.spacing.lg,
            bottom: theme.spacing.lg,
            borderRadius: theme.radius.control,
            backgroundColor: theme.colors.accent,
          },
        ]}
      >
        <MaterialIcons name="add" size={26} color={theme.colors.onAccent} />
      </Pressable>

      <BottomSheetModal visible={sheetOpen} onClose={() => setSheetOpen(false)} maxHeightPercent="85%">
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
            <View style={styles.sheetHeader}>
              <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
                {editingAccount ? 'Edit account' : 'New account'}
              </Text>
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => setSheetOpen(false)}
                style={[styles.textBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
                  Close
                </Text>
              </Pressable>
            </View>

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Name</Text>
              <TextInput
                value={formName}
                onChangeText={setFormName}
                placeholder="HDFC Savings"
                placeholderTextColor={theme.colors.ink.muted}
                maxLength={40}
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

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>Type</Text>
              <SegmentedControl
                options={ACCOUNT_TYPE_OPTIONS}
                value={formType}
                onChange={setFormType}
              />
            </View>

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                {`Opening balance (${currency.symbol.trim()})`}
              </Text>
              <TextInput
                value={formOpening}
                onChangeText={setFormOpening}
                placeholder="0"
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

            {editingAccount ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={handleToggleArchive}
                style={[styles.archiveBtn, { minHeight: theme.touch.minTarget }]}
              >
                <Text
                  style={[
                    theme.typography.bodyMedium,
                    {
                      color: editingAccount.archived
                        ? theme.colors.accentInk
                        : theme.colors.money.danger,
                    },
                  ]}
                >
                  {editingAccount.archived ? 'Restore account' : 'Archive account'}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </BottomSheetModal>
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
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listWrap: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowLeft: {
    flex: 1,
    paddingRight: 12,
  },
  editBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fab: {
    position: 'absolute',
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  archiveBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
