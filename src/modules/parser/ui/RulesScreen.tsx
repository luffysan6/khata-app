import { FlashList } from '@shopify/flash-list';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  FloatingAddButton,
  ScreenHeader,
  SegmentedControl,
  recordDiagnostic,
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
  type RulesEditorData,
} from '../service';
import { RuleListRow, type RuleRowUnion, type RuleTab } from './components/RuleListRow';
import { RuleFormSheet } from './sheets/RuleFormSheet';

const TAB_OPTIONS: ReadonlyArray<{ value: RuleTab; label: string }> = [
  { value: 'categories', label: 'Categories' },
  { value: 'intent', label: 'Intent words' },
  { value: 'aliases', label: '@Aliases' },
];

export function RulesScreen() {
  const theme = useAppTheme();
  const router = useRouter();

  const [tab, setTab] = useState<RuleTab>('categories');
  const [data, setData] = useState<RulesEditorData>({
    categoryRules: [],
    accountAliases: [],
    intentWords: [],
  });
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [term, setTerm] = useState('');
  const [targetCategoryId, setTargetCategoryId] = useState('');
  const [targetAccountId, setTargetAccountId] = useState('');
  const [intentKind, setIntentKind] = useState<'expense' | 'income'>('expense');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [rulesData, accs, cats] = await Promise.all([
        getRulesEditorData(),
        getActiveAccounts(),
        getActiveCategories(),
      ]);
      setData(rulesData);
      setAccounts(accs);
      setCategories(cats);
      setTargetCategoryId((prev) => prev || cats[0]?.id || '');
      setTargetAccountId((prev) => prev || accs[0]?.id || '');
      setErrorMessage(null);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('parser.rulesLoad', err));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadAll();
    }, [loadAll])
  );

  const rows: RuleRowUnion[] = useMemo(() => {
    if (tab === 'categories') {
      return data.categoryRules.map((item) => ({ rowKind: 'categories', data: item }));
    }
    if (tab === 'aliases') {
      return data.accountAliases.map((item) => ({ rowKind: 'aliases', data: item }));
    }
    return data.intentWords.map((item) => ({ rowKind: 'intent', data: item }));
  }, [data, tab]);

  const handleOpenAdd = () => {
    setTerm('');
    setFormError(null);
    setSheetOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setFormError(null);
    try {
      if (tab === 'categories') {
        await addCategoryKeywordRule(term, targetCategoryId);
      } else if (tab === 'aliases') {
        await addAccountAliasRule(term, targetAccountId);
      } else {
        await addIntentWord(term, intentKind);
      }
      setSheetOpen(false);
      await loadAll();
    } catch (err: unknown) {
      setFormError(recordDiagnostic('parser.ruleSave', err));
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = useCallback(
    async (item: RuleRowUnion) => {
      try {
        if (item.rowKind === 'intent') {
          await removeIntentWord(item.data);
        } else {
          await removeKeywordRuleById(item.data.id);
        }
        await loadAll();
      } catch (err: unknown) {
        setErrorMessage(recordDiagnostic('parser.ruleDelete', err));
      }
    },
    [loadAll]
  );

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: theme.colors.bg.canvas }]}
    >
      <ScreenHeader title="Parser & rules" onBack={() => router.back()} />

      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingVertical: theme.spacing.md,
          backgroundColor: theme.colors.bg.surface,
          borderBottomWidth: theme.touch.hairline,
          borderBottomColor: theme.colors.border.hairline,
        }}
      >
        <SegmentedControl options={TAB_OPTIONS} value={tab} onChange={setTab} />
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
        data={rows}
        keyExtractor={(item) => `${item.rowKind}:${item.data.id}`}
        renderItem={({ item }) => (
          <RuleListRow item={item} onRemove={(entry) => void handleRemove(entry)} />
        )}
        ListEmptyComponent={
          <View style={{ padding: theme.spacing.xl, gap: theme.spacing.sm }}>
            <Text style={[theme.typography.bodyMedium, { color: theme.colors.ink.primary }]}>
              No rules in this section yet
            </Text>
            <Text style={[theme.typography.body, { color: theme.colors.ink.muted }]}>
              Tap + to teach the deterministic parser your own words and @aliases.
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 96 }}
      />

      <FloatingAddButton onPress={handleOpenAdd} accessibilityLabel="Add parser rule" />

      <RuleFormSheet
        visible={sheetOpen}
        tab={tab}
        term={term}
        targetCategoryId={targetCategoryId}
        targetAccountId={targetAccountId}
        intentKind={intentKind}
        categories={categories}
        accounts={accounts}
        saving={saving}
        formError={formError}
        onChangeTerm={setTerm}
        onChangeCategoryId={setTargetCategoryId}
        onChangeAccountId={setTargetAccountId}
        onChangeIntentKind={setIntentKind}
        onSave={() => void handleSave()}
        onClose={() => setSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
});
