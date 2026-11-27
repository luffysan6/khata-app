import type { ParseContext, ParseDraft, ParserRule } from './types';

export const DEFAULT_EXPENSE_INTENT_WORDS: readonly string[] = [
  'paid',
  'pay',
  'bought',
  'buy',
  'spent',
  'spend',
  'purchased',
  'bill',
];

export const DEFAULT_INCOME_INTENT_WORDS: readonly string[] = [
  'received',
  'got',
  'earned',
  'credited',
  'salary',
  'refund',
  'reimbursed',
];

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeNote(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export interface ParseAmountTokenOptions {
  minorDecimals?: 0 | 2;
  currencySymbol?: string;
}

/**
 * Parses numeric amount strings ("250", "1,250.50", "1.5k", "2K") into integer minor units.
 */
export function parseAmountTokenToMinor(
  rawToken: string,
  options: ParseAmountTokenOptions = {}
): number | null {
  const minorDecimals = options.minorDecimals ?? 2;
  let cleaned = rawToken.replace(/[,+]/g, '').trim();
  const extraSymbol = options.currencySymbol?.trim();
  if (extraSymbol) {
    cleaned = cleaned.split(extraSymbol).join('');
  }
  cleaned = cleaned.replace(/[₹$€£¥]/g, '').trim();
  if (!cleaned) {
    return null;
  }

  const shorthandMatch = /^(\d+)(?:\.(\d+))?([kK])$/.exec(cleaned);
  if (shorthandMatch) {
    const whole = Number.parseInt(shorthandMatch[1], 10);
    const frac = shorthandMatch[2] ?? '';
    const scaleDecimals = minorDecimals === 0 ? 3 : 5;
    // 1k = 1000 major units (100000 minor when 2 decimals, 1000 when 0 decimals).
    const padded = frac.slice(0, scaleDecimals).padEnd(scaleDecimals, '0');
    const multiplier = minorDecimals === 0 ? 1000 : 100000;
    const minor = whole * multiplier + Number.parseInt(padded, 10);
    return Number.isSafeInteger(minor) && minor > 0 ? minor : null;
  }

  if (minorDecimals === 0) {
    if (!/^\d+$/.test(cleaned)) {
      return null;
    }
    const whole = Number.parseInt(cleaned, 10);
    return Number.isSafeInteger(whole) && whole > 0 ? whole : null;
  }

  const standardMatch = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!standardMatch) {
    return null;
  }

  const major = Number.parseInt(standardMatch[1], 10);
  const fracRaw = standardMatch[2] ?? '';
  const frac =
    fracRaw.length === 0
      ? 0
      : fracRaw.length === 1
        ? Number.parseInt(fracRaw, 10) * 10
        : Number.parseInt(fracRaw, 10);

  const minor = major * 100 + frac;
  return Number.isSafeInteger(minor) && minor > 0 ? minor : null;
}

/**
 * 1. AmountRule: extracts the first standalone monetary number (supporting 1.5k / 2k shorthand)
 * and removes only that amount token from the note.
 */
export const amountRule: ParserRule = {
  id: 'amount',
  apply(draft, context) {
    const customSym = context.currency?.symbol?.trim();
    const symGroup = customSym ? `(?:[₹$€£¥]|${escapeRegex(customSym)})?` : '[₹$€£¥]?';
    const tokenPattern = new RegExp(`(^|\\s)([+]?${symGroup}\\d[\\d,]*(?:\\.\\d+)?[kK]?)(?=\\s|$)`);
    const match = tokenPattern.exec(draft.workingText);
    if (!match) {
      return draft;
    }

    const token = match[2];
    const amountMinor = parseAmountTokenToMinor(token, {
      minorDecimals: context.currency?.minorDecimals ?? 2,
      currencySymbol: context.currency?.symbol,
    });
    if (amountMinor === null) {
      return draft;
    }

    const hasPlus = token.startsWith('+');
    const matchStart = match.index + match[1].length;
    const matchEnd = matchStart + token.length;
    const withoutAmount = normalizeNote(
      `${draft.workingText.slice(0, matchStart)} ${draft.workingText.slice(matchEnd)}`
    );

    return {
      ...draft,
      amountMinor,
      explicitSignType: hasPlus ? 'income' : draft.explicitSignType,
      workingText: withoutAmount,
    };
  },
};

/**
 * 2. ExplicitSignRule: leading "+" at start of text indicates income.
 */
export const explicitSignRule: ParserRule = {
  id: 'explicit_sign',
  apply(draft, context) {
    if (draft.explicitSignType === 'income') {
      return draft;
    }
    if (/^\s*\+/.test(context.rawText)) {
      return {
        ...draft,
        explicitSignType: 'income',
        workingText: normalizeNote(draft.workingText.replace(/^\s*\+\s*/, '')),
      };
    }
    return draft;
  },
};

/**
 * 3. AccountTagRule: extracts "@tag" tokens, resolves matching account or account alias,
 * and strips matched @tags from the note.
 */
export const accountTagRule: ParserRule = {
  id: 'account_tag',
  apply(draft, context) {
    const tagRegex = /(^|\s)@([a-zA-Z0-9_-]+)/g;
    let working = draft.workingText;
    let matchedAccountId = draft.accountId;
    let matchedAccountName = draft.accountName;

    const matches = Array.from(draft.workingText.matchAll(tagRegex));
    for (const m of matches) {
      const tag = m[2].toLowerCase();
      const aliasRule = context.keywordRules.find(
        (r) => r.kind === 'account' && r.keyword.toLowerCase() === tag
      );

      const account =
        (aliasRule
          ? context.accounts.find(
              (a) =>
                a.id === aliasRule.target ||
                a.name.toLowerCase() === aliasRule.target.toLowerCase()
            )
          : undefined) ??
        context.accounts.find(
          (a) => a.name.toLowerCase() === tag || a.type.toLowerCase() === tag
        );

      if (account) {
        matchedAccountId = account.id;
        matchedAccountName = account.name;
        working = working.replace(
          new RegExp(`(^|\\s)@${escapeRegex(m[2])}(?=\\s|$)`, 'i'),
          ' '
        );
      }
    }

    return {
      ...draft,
      accountId: matchedAccountId,
      accountName: matchedAccountName,
      workingText: normalizeNote(working),
    };
  },
};

function hasWholeWord(text: string, word: string): boolean {
  const re = new RegExp(`(?:^|[^a-zA-Z0-9_])${escapeRegex(word)}(?:$|[^a-zA-Z0-9_])`, 'i');
  return re.test(text);
}

/**
 * 4. IntentKeywordRule: whole-word case-insensitive match for expense/income intent words.
 * Matched words remain in the note. Conflicting expense+income words trigger needsReview.
 */
export const intentKeywordRule: ParserRule = {
  id: 'intent_keyword',
  apply(draft, context) {
    const disabled = new Set(
      (context.disabledIntentWords ?? []).map((w) => w.trim().toLowerCase())
    );
    const customExpense = context.keywordRules
      .filter((r) => r.kind === 'intent' && r.target === 'expense')
      .map((r) => r.keyword);
    const customIncome = context.keywordRules
      .filter((r) => r.kind === 'intent' && r.target === 'income')
      .map((r) => r.keyword);

    const expenseWords = [
      ...DEFAULT_EXPENSE_INTENT_WORDS.filter((w) => !disabled.has(w.toLowerCase())),
      ...customExpense,
    ];
    const incomeWords = [
      ...DEFAULT_INCOME_INTENT_WORDS.filter((w) => !disabled.has(w.toLowerCase())),
      ...customIncome,
    ];

    const matchedExpense = expenseWords.some((w) => hasWholeWord(draft.workingText, w));
    const matchedIncome = incomeWords.some((w) => hasWholeWord(draft.workingText, w));

    if (matchedExpense && matchedIncome) {
      return {
        ...draft,
        intentType: null,
        intentConflict: true,
      };
    }

    if (matchedIncome) {
      return {
        ...draft,
        intentType: 'income',
        intentConflict: false,
      };
    }

    if (matchedExpense) {
      return {
        ...draft,
        intentType: 'expense',
        intentConflict: false,
      };
    }

    return draft;
  },
};

function resolveEffectiveType(draft: ParseDraft, context: ParseContext): 'expense' | 'income' {
  if (context.forcedType) {
    return context.forcedType;
  }
  if (draft.explicitSignType) {
    return draft.explicitSignType;
  }
  if (draft.intentType && !draft.intentConflict) {
    return draft.intentType;
  }
  return 'expense';
}

/**
 * 5. CategoryKeywordRule: matches learned keyword -> category rules, preferring highest hitCount
 * and longest keyword match.
 */
export const categoryKeywordRule: ParserRule = {
  id: 'category_keyword',
  apply(draft, context) {
    const effectiveType = resolveEffectiveType(draft, context);
    const candidates = context.keywordRules
      .filter((r) => r.kind === 'category')
      .sort((a, b) => {
        if (b.hitCount !== a.hitCount) {
          return b.hitCount - a.hitCount;
        }
        return b.keyword.length - a.keyword.length;
      });

    for (const rule of candidates) {
      if (!hasWholeWord(draft.workingText, rule.keyword)) {
        continue;
      }
      const category = context.categories.find(
        (c) =>
          (c.id === rule.target || c.name.toLowerCase() === rule.target.toLowerCase()) &&
          c.kind === effectiveType
      );
      if (category) {
        return {
          ...draft,
          categoryId: category.id,
          categoryName: category.name,
        };
      }
    }

    return draft;
  },
};

/**
 * 6. DefaultsRule: applies final type precedence, account fallback, and needsReview flag.
 */
export const defaultsRule: ParserRule = {
  id: 'defaults',
  apply(draft, context) {
    const resolvedType = resolveEffectiveType(draft, context);
    const resolvedAccountId =
      draft.accountId ?? context.defaultAccountId ?? context.accounts[0]?.id ?? null;
    const resolvedAccountName =
      draft.accountName ??
      context.accounts.find((a) => a.id === resolvedAccountId)?.name ??
      null;

    const needsReview = Boolean(
      (!context.forcedType && !draft.explicitSignType && draft.intentConflict) ||
        draft.categoryId === null
    );

    return {
      ...draft,
      resolvedType,
      accountId: resolvedAccountId,
      accountName: resolvedAccountName,
      needsReview,
      workingText: normalizeNote(draft.workingText),
    };
  },
};

export const CORE_PARSER_PIPELINE: readonly ParserRule[] = [
  amountRule,
  explicitSignRule,
  accountTagRule,
  intentKeywordRule,
  categoryKeywordRule,
  defaultsRule,
];
