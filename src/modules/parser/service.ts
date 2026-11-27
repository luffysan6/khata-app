import { getActiveCurrencyConfig, initializeDatabase } from '@/core';
import { getActiveAccounts } from '@/modules/accounts';
import { getActiveCategories } from '@/modules/categories';
import { getDisabledIntentWords, setDisabledIntentWords } from '@/modules/settings';
import { getLastUsedAccountId } from '@/modules/transactions';
import { runParserPipeline } from './pipeline';
import {
  insertKeywordRule,
  listActiveKeywordRules,
  listAllKeywordRuleRows,
  softDeleteKeywordRule,
  upsertCategoryKeywordHit,
} from './repo';
import { DEFAULT_EXPENSE_INTENT_WORDS, DEFAULT_INCOME_INTENT_WORDS } from './rules';
import type { ParseContext, ParseResult } from './types';

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'from',
  'with',
  'into',
  'onto',
  'via',
  'cash',
  'upi',
  'bank',
  'card',
  ...DEFAULT_EXPENSE_INTENT_WORDS,
  ...DEFAULT_INCOME_INTENT_WORDS,
]);

export interface ParseQuickEntryOptions {
  forcedType?: 'expense' | 'income';
}

export async function loadParserContext(): Promise<Omit<ParseContext, 'rawText' | 'forcedType'>> {
  await initializeDatabase();

  const [accounts, categories, keywordRules, disabledIntentWords, lastAccountId] =
    await Promise.all([
      getActiveAccounts(),
      getActiveCategories(),
      listActiveKeywordRules(),
      getDisabledIntentWords(),
      getLastUsedAccountId(),
    ]);

  return {
    accounts,
    categories,
    keywordRules,
    disabledIntentWords,
    defaultAccountId: lastAccountId ?? accounts[0]?.id ?? null,
    currency: getActiveCurrencyConfig(),
  };
}

export async function parseQuickEntry(
  rawText: string,
  options: ParseQuickEntryOptions = {}
): Promise<ParseResult> {
  const ctx = await loadParserContext();
  return runParserPipeline({
    ...ctx,
    rawText,
    forcedType: options.forcedType,
  });
}

/**
 * Extracts learnable keywords from a categorized transaction note and bumps hit counts.
 */
export async function learnCategoryKeywordsFromNote(
  categoryId: string | null,
  note: string
): Promise<void> {
  if (!categoryId || !note.trim()) {
    return;
  }

  const tokens = note
    .toLowerCase()
    .split(/[^a-z0-9]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3 && !/^\d+$/.test(t) && !STOP_WORDS.has(t));

  const uniqueTokens = Array.from(new Set(tokens)).slice(0, 3);
  for (const token of uniqueTokens) {
    await upsertCategoryKeywordHit(token, categoryId);
  }
}

export interface CategoryRuleView {
  id: string;
  keyword: string;
  categoryId: string;
  categoryName: string;
  categoryColor: string;
  hitCount: number;
}

export interface AccountAliasView {
  id: string;
  alias: string;
  accountId: string;
  accountName: string;
}

export interface IntentWordView {
  id: string;
  word: string;
  kind: 'expense' | 'income';
  isDefault: boolean;
  ruleId?: string;
}

export interface RulesEditorData {
  categoryRules: CategoryRuleView[];
  accountAliases: AccountAliasView[];
  intentWords: IntentWordView[];
}

export async function getRulesEditorData(): Promise<RulesEditorData> {
  await initializeDatabase();
  const [rows, accounts, categories, disabledDefaults] = await Promise.all([
    listAllKeywordRuleRows(),
    getActiveAccounts(),
    getActiveCategories(),
    getDisabledIntentWords(),
  ]);

  const catMap = new Map(categories.map((c) => [c.id, c]));
  const accMap = new Map(accounts.map((a) => [a.id, a]));
  const disabledSet = new Set(disabledDefaults.map((w) => w.toLowerCase()));

  const categoryRules: CategoryRuleView[] = [];
  const accountAliases: AccountAliasView[] = [];
  const customIntentWords: IntentWordView[] = [];

  for (const row of rows) {
    if (row.kind === 'category') {
      const cat = catMap.get(row.target);
      if (cat) {
        categoryRules.push({
          id: row.id,
          keyword: row.keyword,
          categoryId: cat.id,
          categoryName: cat.name,
          categoryColor: cat.color,
          hitCount: row.hitCount,
        });
      }
    } else if (row.kind === 'account') {
      const acc = accMap.get(row.target);
      if (acc) {
        accountAliases.push({
          id: row.id,
          alias: row.keyword,
          accountId: acc.id,
          accountName: acc.name,
        });
      }
    } else if (row.kind === 'intent') {
      const targetKind = row.target === 'income' ? 'income' : 'expense';
      customIntentWords.push({
        id: `custom:${row.id}`,
        word: row.keyword,
        kind: targetKind,
        isDefault: false,
        ruleId: row.id,
      });
    }
  }

  const defaultExpense: IntentWordView[] = DEFAULT_EXPENSE_INTENT_WORDS.filter(
    (w) => !disabledSet.has(w.toLowerCase())
  ).map((word) => ({
    id: `default:expense:${word}`,
    word,
    kind: 'expense',
    isDefault: true,
  }));

  const defaultIncome: IntentWordView[] = DEFAULT_INCOME_INTENT_WORDS.filter(
    (w) => !disabledSet.has(w.toLowerCase())
  ).map((word) => ({
    id: `default:income:${word}`,
    word,
    kind: 'income',
    isDefault: true,
  }));

  return {
    categoryRules,
    accountAliases,
    intentWords: [...defaultExpense, ...defaultIncome, ...customIntentWords],
  };
}

export async function addCategoryKeywordRule(
  keyword: string,
  categoryId: string
): Promise<void> {
  await initializeDatabase();
  const clean = keyword.trim().toLowerCase();
  if (!clean) {
    throw new Error('Keyword is required');
  }
  await insertKeywordRule('category', clean, categoryId);
}

export async function addAccountAliasRule(
  alias: string,
  accountId: string
): Promise<void> {
  await initializeDatabase();
  const clean = alias.trim().toLowerCase().replace(/^@/, '');
  if (!clean) {
    throw new Error('Alias is required');
  }
  await insertKeywordRule('account', clean, accountId);
}

export async function addIntentWord(
  word: string,
  kind: 'expense' | 'income'
): Promise<void> {
  await initializeDatabase();
  const clean = word.trim().toLowerCase();
  if (!clean) {
    throw new Error('Word is required');
  }

  // Re-enable if it was a disabled default word.
  const disabled = await getDisabledIntentWords();
  if (disabled.includes(clean)) {
    await setDisabledIntentWords(disabled.filter((w) => w !== clean));
    return;
  }

  const isBuiltinExpense = DEFAULT_EXPENSE_INTENT_WORDS.includes(clean);
  const isBuiltinIncome = DEFAULT_INCOME_INTENT_WORDS.includes(clean);
  if (
    (kind === 'expense' && isBuiltinExpense) ||
    (kind === 'income' && isBuiltinIncome)
  ) {
    return;
  }

  await insertKeywordRule('intent', clean, kind);
}

export async function removeIntentWord(item: IntentWordView): Promise<void> {
  await initializeDatabase();
  if (item.isDefault) {
    const disabled = await getDisabledIntentWords();
    const clean = item.word.toLowerCase();
    if (!disabled.includes(clean)) {
      await setDisabledIntentWords([...disabled, clean]);
    }
    return;
  }
  if (item.ruleId) {
    await softDeleteKeywordRule(item.ruleId);
  }
}

export async function removeKeywordRuleById(id: string): Promise<void> {
  await initializeDatabase();
  await softDeleteKeywordRule(id);
}
