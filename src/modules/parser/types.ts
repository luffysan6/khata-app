import type { TransactionType } from '@/modules/transactions';

export interface ParserAccountItem {
  id: string;
  name: string;
  type: 'cash' | 'bank' | 'upi' | 'card';
}

export interface ParserCategoryItem {
  id: string;
  name: string;
  kind: 'expense' | 'income';
}

export interface ParserKeywordRuleItem {
  kind: 'category' | 'intent' | 'account';
  keyword: string;
  target: string;
  hitCount: number;
}

export interface ParseContext {
  rawText: string;
  forcedType?: 'expense' | 'income';
  accounts: readonly ParserAccountItem[];
  categories: readonly ParserCategoryItem[];
  keywordRules: readonly ParserKeywordRuleItem[];
  disabledIntentWords?: readonly string[];
  defaultAccountId: string | null;
  currency?: {
    symbol: string;
    minorDecimals: 0 | 2;
  };
}

export interface ParseDraft {
  workingText: string;
  amountMinor: number | null;
  explicitSignType: 'expense' | 'income' | null;
  intentType: 'expense' | 'income' | null;
  intentConflict: boolean;
  accountId: string | null;
  accountName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  resolvedType: TransactionType | null;
  needsReview: boolean;
  tags?: string[];
}

export interface ParseResult {
  amountMinor: number | null;
  type: 'expense' | 'income';
  accountId: string | null;
  accountName: string | null;
  categoryId: string | null;
  categoryName: string | null;
  note: string;
  needsReview: boolean;
  tags?: string[];
}

export interface ParserRule {
  id: string;
  apply: (draft: ParseDraft, context: ParseContext) => ParseDraft;
}
