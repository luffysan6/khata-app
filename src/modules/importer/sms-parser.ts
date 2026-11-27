import { parseDecimalToMinor } from '@/core/money';
import { parseFlexibleDateMs, type ParsedStatementDraft } from './csv';

const EXPENSE_HINT_RE = /\b(debited|spent|paid|withdrawn|sent|dr|purchase|debited by)\b/i;
const INCOME_HINT_RE = /\b(credited|received|deposited|refund|cr|reimbursed)\b/i;

const CURRENCY_AMOUNT_RE =
  /(?:^|\s)([+-]?\s*(?:rs\.?|inr|usd|eur|gbp|jpy|[₹$€£¥])\s*\d[\d,]*(?:\.\d{1,2})?|\d[\d,]*(?:\.\d{1,2}))(?=\s|$|[.,;])/i;

const EMBEDDED_DATE_RE =
  /\b(\d{4}[-/]\d{1,2}[-/]\d{1,2}|\d{1,2}[-/]\d{1,2}[-/]\d{2,4}|\d{1,2}[\s-][A-Za-z]{3,9}[\s,-]+\d{2,4})\b/;

/**
 * Splits multi-line or multi-SMS pasted text into individual transaction statement snippets.
 */
export function splitPastedStatementEntries(rawText: string): string[] {
  const normalized = rawText.replace(/\r\n/g, '\n').trim();
  if (!normalized) {
    return [];
  }

  if (/\n\s*\n/.test(normalized)) {
    return normalized
      .split(/\n\s*\n+/)
      .map((block) => block.replace(/\s+/g, ' ').trim())
      .filter((block) => block.length > 0);
  }

  return normalized
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

/**
 * Deterministically parses pasted bank/UPI SMS or ledger lines into candidate statement drafts.
 */
export function parsePastedStatementText(
  rawText: string,
  minorDecimals: 0 | 2 = 2,
  referenceMs: number = Date.now()
): ParsedStatementDraft[] {
  const entries = splitPastedStatementEntries(rawText);
  const drafts: ParsedStatementDraft[] = [];

  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i];

    const dateMatch = EMBEDDED_DATE_RE.exec(entry);
    const occurredAt =
      (dateMatch ? parseFlexibleDateMs(dateMatch[1]) : null) ?? referenceMs;

    const entryWithoutDate = dateMatch ? entry.replace(dateMatch[0], ' ') : entry;
    const amountMatch = CURRENCY_AMOUNT_RE.exec(entryWithoutDate);
    if (!amountMatch) {
      continue;
    }

    const rawToken = amountMatch[1].trim();
    const cleanedToken = rawToken
      .replace(/^(rs\.?|inr|usd|eur|gbp|jpy)\s*/i, '')
      .replace(/^[+-]\s*/, '')
      .trim();

    const amountMinor = parseDecimalToMinor(cleanedToken, { minorDecimals });
    if (amountMinor === null || amountMinor <= 0) {
      continue;
    }

    const hasIncomeHint = INCOME_HINT_RE.test(entry);
    const hasExpenseHint = EXPENSE_HINT_RE.test(entry);
    const explicitPlus = rawToken.startsWith('+');
    const explicitMinus = rawToken.startsWith('-');

    let type: 'expense' | 'income' = 'expense';
    if (explicitPlus || (hasIncomeHint && !hasExpenseHint)) {
      type = 'income';
    } else if (explicitMinus || hasExpenseHint) {
      type = 'expense';
    }

    const cleanedDescription = entryWithoutDate
      .replace(amountMatch[0], ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 180);

    drafts.push({
      sourceIndex: i,
      rawText: entry,
      occurredAt,
      type,
      amountMinor,
      description: cleanedDescription || entry.slice(0, 180),
    });
  }

  return drafts;
}
