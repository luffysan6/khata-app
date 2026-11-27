import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BottomSheetModal,
  CategoryStrip,
  PickerSheet,
  SegmentedControl,
  useAppTheme,
} from '@/core';
import { getActiveAccounts, type AccountRow } from '@/modules/accounts';
import { getActiveCategories, type CategoryRow } from '@/modules/categories';
import {
  addAccountAliasRule,
  addCategoryKeywordRule,
  addIntentWord,
  getRulesEditorData,
  removeIntentWord,
  removeKeywordRuleById,
  type AccountAliasView,
  type CategoryRuleView,
  type IntentWordView,
  type RulesEditorData,
} from '../service';

type RulesTab = 'categories' | 'intent' | 'aliases';

const TAB_OPTIONS: ReadonlyArray<{ value: RulesTab; label: string }> = [
  { value: 'categories', label: 'Categories' },
  { value: 'intent', label: 'Intent words' },
  { value: 'aliases', label: '@Aliases' },
];

const INTENT_KIND_OPTIONS: ReadonlyArray<{ value: 'expense' | 'income'; label: string }> = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

export function RulesScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const [tab, setTab] = useState<RulesTab>('categories');
  const [data, setData] = useState<RulesEditorData>({
    categoryRules: [],
    accountAliases: [],
    intentWords: [],
  });
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [accounts, setAccounts] = useState<AccountRow[]>([]);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [formKeyword, setFormKeyword] = useState('');
  const [formCategoryId, setFormCategoryId] = useState<string | null>(null);
  const [formAccountId, setFormAccountId] = useState<string | null>(null);
  const [formIntentKind, setFormIntentKind] = useState<'expense' | 'income'>('expense');
  const [accountPickerOpen, setAccountPickerOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    const [rulesData, cats, accs] = await Promise.all([
      getRulesEditorData(),
      getActiveCategories(),
      getActiveAccounts(),
    ]);
    setData(rulesData);
    setCategories(cats);
    setAccounts(accs);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAll().catch(() => undefined);
    }, [loadAll])
  );

  const openAdd = () => {
    setFormKeyword('');
    setFormCategoryId(categories[0]?.id ?? null);
    setFormAccountId(accounts[0]?.id ?? null);
    setFormIntentKind('expense');
    setFormError(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    setFormError(null);
    try {
      if (tab === 'categories') {
        if (!formCategoryId) {
          setFormError('Select a category');
          return;
        }
        await addCategoryKeywordRule(formKeyword, formCategoryId);
      } else if (tab === 'intent') {
        await addIntentWord(formKeyword, formIntentKind);
      } else {
        if (!formAccountId) {
          setFormError('Select an account');
          return;
        }
        await addAccountAliasRule(formKeyword, formAccountId);
      }
      setSheetOpen(false);
      await loadAll();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Could not save rule');
    }
  };

  const selectedAccount = useMemo(
    () => accounts.find((a) => a.id === formAccountId) ?? null,
    [accounts, formAccountId]
  );

  const accountOptions = useMemo(
    () => accounts.map((a) => ({ id: a.id, label: a.name, meta: a.type.toUpperCase() })),
    [accounts]
  );

  const listData =
    tab === 'categories'
      ? data.categoryRules
      : tab === 'intent'
        ? data.intentWords
        : data.accountAliases;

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
          Quick-entry rules
        </Text>
        <Pressable
          accessibilityRole="button"
          android_ripple={{ color: theme.colors.ripple }}
          onPress={openAdd}
          style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget, paddingHorizontal: theme.spacing.sm }]}
        >
          <Text style={[theme.typography.bodyMedium, { color: theme.colors.accentInk }]}>
            Add
          </Text>
        </Pressable>
      </View>

      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        }}
      >
        <SegmentedControl options={TAB_OPTIONS} value={tab} onChange={setTab} />
      </View>

      <View style={styles.listWrap}>
        <FlashList
          data={listData as Array<CategoryRuleView | IntentWordView | AccountAliasView>}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => {
            if (tab === 'categories') {
              const row = item as CategoryRuleView;
              return (
                <View
                  style={[
                    styles.row,
                    {
                      minHeight: 56,
                      paddingHorizontal: theme.spacing.lg,
                      backgroundColor: theme.colors.bg.surface,
                      borderBottomWidth: theme.touch.hairline,
                      borderBottomColor: theme.colors.border.hairline,
                    },
                  ]}
                >
                  <View style={[styles.dot, { backgroundColor: row.categoryColor }]} />
                  <View style={styles.rowMiddle}>
                    <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                      {row.keyword}
                    </Text>
                    <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                      {`${row.categoryName} · ${row.hitCount} hits`}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    android_ripple={{ color: theme.colors.ripple }}
                    onPress={() => {
                      removeKeywordRuleById(row.id)
                        .then(loadAll)
                        .catch(() => undefined);
                    }}
                    style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
                  >
                    <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
                      Remove
                    </Text>
                  </Pressable>
                </View>
              );
            }

            if (tab === 'intent') {
              const row = item as IntentWordView;
              return (
                <View
                  style={[
                    styles.row,
                    {
                      minHeight: 56,
                      paddingHorizontal: theme.spacing.lg,
                      backgroundColor: theme.colors.bg.surface,
                      borderBottomWidth: theme.touch.hairline,
                      borderBottomColor: theme.colors.border.hairline,
                    },
                  ]}
                >
                  <View style={styles.rowMiddle}>
                    <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                      {row.word}
                    </Text>
                    <Text
                      style={[
                        theme.typography.meta,
                        {
                          color:
                            row.kind === 'income'
                              ? theme.colors.money.income
                              : theme.colors.ink.muted,
                        },
                      ]}
                    >
                      {row.kind === 'income' ? 'Income' : 'Expense'}
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    android_ripple={{ color: theme.colors.ripple }}
                    onPress={() => {
                      removeIntentWord(row)
                        .then(loadAll)
                        .catch(() => undefined);
                    }}
                    style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
                  >
                    <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
                      Remove
                    </Text>
                  </Pressable>
                </View>
              );
            }

            const row = item as AccountAliasView;
            return (
              <View
                style={[
                  styles.row,
                  {
                    minHeight: 56,
                    paddingHorizontal: theme.spacing.lg,
                    backgroundColor: theme.colors.bg.surface,
                    borderBottomWidth: theme.touch.hairline,
                    borderBottomColor: theme.colors.border.hairline,
                  },
                ]}
              >
                <View style={styles.rowMiddle}>
                  <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                    {`@${row.alias}`}
                  </Text>
                  <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                    {row.accountName}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  android_ripple={{ color: theme.colors.ripple }}
                  onPress={() => {
                    removeKeywordRuleById(row.id)
                      .then(loadAll)
                      .catch(() => undefined);
                  }}
                  style={[styles.barBtn, { minWidth: theme.touch.minTarget, minHeight: theme.touch.minTarget }]}
                >
                  <Text style={[theme.typography.meta, { color: theme.colors.money.danger }]}>
                    Remove
                  </Text>
                </Pressable>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={[styles.empty, { padding: theme.spacing.xxl }]}>
              <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                No rules configured here yet
              </Text>
            </View>
          }
        />
      </View>

      <BottomSheetModal visible={sheetOpen} onClose={() => setSheetOpen(false)}>
        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={{ padding: theme.spacing.lg, gap: theme.spacing.md }}>
            <View style={styles.sheetHeader}>
              <Text style={[theme.typography.title, { color: theme.colors.ink.primary }]}>
                {tab === 'categories'
                  ? 'Add category keyword'
                  : tab === 'intent'
                    ? 'Add intent word'
                    : 'Add @alias'}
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

            <View style={{ gap: theme.spacing.xs }}>
              <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                {tab === 'aliases' ? 'Alias (without @)' : 'Word or keyword'}
              </Text>
              <TextInput
                value={formKeyword}
                onChangeText={setFormKeyword}
                placeholder={
                  tab === 'categories' ? 'chai' : tab === 'intent' ? 'diya / mila' : 'gpay'
                }
                placeholderTextColor={theme.colors.ink.muted}
                autoCapitalize="none"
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

            {tab === 'categories' ? (
              <View style={{ gap: theme.spacing.xs }}>
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                  Category
                </Text>
                <CategoryStrip
                  categories={categories}
                  selectedId={formCategoryId}
                  onSelect={setFormCategoryId}
                />
              </View>
            ) : null}

            {tab === 'intent' ? (
              <View style={{ gap: theme.spacing.xs }}>
                <Text style={[theme.typography.meta, { color: theme.colors.ink.muted }]}>
                  Maps to type
                </Text>
                <SegmentedControl
                  options={INTENT_KIND_OPTIONS}
                  value={formIntentKind}
                  onChange={setFormIntentKind}
                />
              </View>
            ) : null}

            {tab === 'aliases' ? (
              <Pressable
                accessibilityRole="button"
                android_ripple={{ color: theme.colors.ripple }}
                onPress={() => setAccountPickerOpen(true)}
                style={[
                  styles.pickerRow,
                  {
                    minHeight: theme.touch.minTarget,
                    borderTopWidth: theme.touch.hairline,
                    borderBottomWidth: theme.touch.hairline,
                    borderColor: theme.colors.border.hairline,
                  },
                ]}
              >
                <Text style={[theme.typography.body, { color: theme.colors.ink.secondary }]}>
                  Account
                </Text>
                <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
                  {selectedAccount?.name ?? 'Select'}
                </Text>
              </Pressable>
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
              style={[
                styles.primaryBtn,
                {
                  minHeight: 52,
                  borderRadius: theme.radius.control,
                  backgroundColor: theme.colors.accent,
                },
              ]}
            >
              <Text style={[theme.typography.bodyMedium, { color: theme.colors.onAccent }]}>
                Save
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </BottomSheetModal>

      <PickerSheet
        visible={accountPickerOpen}
        title="Target account"
        options={accountOptions}
        selectedId={formAccountId}
        onSelect={setFormAccountId}
        onClose={() => setAccountPickerOpen(false)}
      />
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
  listWrap: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryBtn: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
