import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  FloatingAddButton,
  ScreenHeader,
  eventBus,
  formatMoney,
  parseMoneyInputToMinor,
  recordDiagnostic,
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
import { AccountListRow } from './components/AccountListRow';
import { AccountFormSheet } from './sheets/AccountFormSheet';

function parseSignedMinor(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) {
    return 0;
  }
  const negative = trimmed.startsWith('-');
  const unsigned = negative ? trimmed.slice(1).trim() : trimmed;
  const parsed = parseMoneyInputToMinor(unsigned);
  if (parsed === null) {
    return null;
  }
  return negative ? -parsed : parsed;
}

function signedMinorToText(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  const whole = Math.trunc(abs / 100);
  const frac = abs % 100;
  return frac === 0 ? `${sign}${whole}` : `${sign}${whole}.${String(frac).padStart(2, '0')}`;
}

export function AccountsScreen() {
  const theme = useAppTheme();
  const router = useRouter();
  useCurrencyConfig();

  const [accounts, setAccounts] = useState<AccountWithBalance[]>([]);
  const [totalMinor, setTotalMinor] = useState(0);
  const [showArchived, setShowArchived] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountWithBalance | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('bank');
  const [openingText, setOpeningText] = useState('0');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const res = await getAccountsWithBalances(showArchived);
      setAccounts(res.accounts);
      setTotalMinor(res.totalActiveMinor);
      setErrorMessage(null);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('accounts.load', err));
    }
  }, [showArchived]);

  useFocusEffect(
    useCallback(() => {
      void loadData();
    }, [loadData])
  );

  useEffect(() => {
    const refresh = () => void loadData();
    const unsubs = [
      eventBus.on('transaction.created', refresh),
      eventBus.on('transaction.updated', refresh),
      eventBus.on('transaction.deleted', refresh),
      eventBus.on('account.updated', refresh),
      eventBus.on('transactions.bulkChanged', refresh),
    ];
    return () => unsubs.forEach((u) => u());
  }, [loadData]);

  const openCreate = () => {
    setEditingAccount(null);
    setName('');
    setType('bank');
    setOpeningText('0');
    setFormError(null);
    setSheetOpen(true);
  };

  const openEdit = (item: AccountWithBalance) => {
    setEditingAccount(item);
    setName(item.name);
    setType(item.type);
    setOpeningText(signedMinorToText(item.openingBalanceMinor));
    setFormError(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    const openingMinor = parseSignedMinor(openingText);
    if (openingMinor === null) {
      setFormError('Enter a valid opening balance');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      if (editingAccount) {
        await updateAccount(editingAccount.id, {
          name: name.trim(),
          type,
          openingBalanceMinor: openingMinor,
        });
      } else {
        await createAccount({
          name: name.trim(),
          type,
          openingBalanceMinor: openingMinor,
        });
      }
      setSheetOpen(false);
      await loadData();
    } catch (err: unknown) {
      setFormError(recordDiagnostic('accounts.save', err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleArchive = async () => {
    if (!editingAccount) {
      return;
    }
    setSaving(true);
    try {
      await setAccountArchived(editingAccount.id, !editingAccount.archived);
      setSheetOpen(false);
      await loadData();
    } catch (err: unknown) {
      setFormError(recordDiagnostic('accounts.archive', err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <ScreenHeader
        title="Accounts"
        onBack={() => router.back()}
        rightSlot={
          <Pressable
            accessibilityRole="button"
            android_ripple={{ color: theme.colors.ripple }}
            onPress={() => setShowArchived((v) => !v)}
            style={[styles.headerBtn, { paddingHorizontal: theme.spacing.md }]}
          >
            <Text style={[theme.typography.metaMedium, { color: theme.colors.accentInk }]}>
              {showArchived ? 'Hide archived' : 'Show archived'}
            </Text>
          </Pressable>
        }
      />

      <View
        style={[
          styles.summaryStrip,
          {
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.border.hairline,
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.md,
          },
        ]}
      >
        <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
          Active balance
        </Text>
        <Text
          style={[
            theme.typography.title,
            theme.typography.amountTabular,
            {
              color: totalMinor < 0 ? theme.colors.money.danger : theme.colors.ink.primary,
            },
          ]}
        >
          {formatMoney(totalMinor)}
        </Text>
      </View>

      {errorMessage ? (
        <View
          style={{
            paddingHorizontal: theme.spacing.lg,
            paddingVertical: theme.spacing.sm,
            backgroundColor: theme.colors.bg.surface,
            borderBottomWidth: theme.touch.hairline,
            borderBottomColor: theme.colors.money.danger,
          }}
        >
          <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
            {errorMessage}
          </Text>
        </View>
      ) : null}

      <FlashList
        data={accounts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <AccountListRow item={item} onPress={openEdit} />}
        ListEmptyComponent={
          <View style={{ padding: theme.spacing.xl, gap: theme.spacing.sm }}>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              No accounts found
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 96 }}
      />

      <FloatingAddButton onPress={openCreate} accessibilityLabel="Add account" />

      <AccountFormSheet
        visible={sheetOpen}
        editingAccount={editingAccount}
        name={name}
        type={type}
        openingText={openingText}
        saving={saving}
        formError={formError}
        onChangeName={setName}
        onChangeType={setType}
        onChangeOpeningText={setOpeningText}
        onSave={handleSave}
        onToggleArchive={handleToggleArchive}
        onClose={() => setSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  headerBtn: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
