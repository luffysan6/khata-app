export type NumberGrouping = 'indian' | 'standard';

export interface CurrencyConfig {
  code: string;
  symbol: string;
  minorDecimals: 0 | 2;
  grouping: NumberGrouping;
}

export const DEFAULT_CURRENCY_CONFIG: CurrencyConfig = {
  code: 'INR',
  symbol: '₹',
  minorDecimals: 2,
  grouping: 'indian',
};

export const CURRENCY_PRESETS: readonly CurrencyConfig[] = [
  DEFAULT_CURRENCY_CONFIG,
  { code: 'USD', symbol: '$', minorDecimals: 2, grouping: 'standard' },
  { code: 'EUR', symbol: '€', minorDecimals: 2, grouping: 'standard' },
  { code: 'GBP', symbol: '£', minorDecimals: 2, grouping: 'standard' },
  { code: 'JPY', symbol: '¥', minorDecimals: 0, grouping: 'standard' },
  { code: 'SGD', symbol: 'S$', minorDecimals: 2, grouping: 'standard' },
  { code: 'AED', symbol: 'AED ', minorDecimals: 2, grouping: 'standard' },
  { code: 'CAD', symbol: 'CA$', minorDecimals: 2, grouping: 'standard' },
];

let activeCurrencyConfig: CurrencyConfig = { ...DEFAULT_CURRENCY_CONFIG };

export function getActiveCurrencyConfig(): CurrencyConfig {
  return activeCurrencyConfig;
}

export function setActiveCurrencyConfig(next: CurrencyConfig): void {
  activeCurrencyConfig = {
    code: next.code.trim() || DEFAULT_CURRENCY_CONFIG.code,
    symbol: next.symbol || DEFAULT_CURRENCY_CONFIG.symbol,
    minorDecimals: next.minorDecimals === 0 ? 0 : 2,
    grouping: next.grouping === 'standard' ? 'standard' : 'indian',
  };
}

export interface FormatMoneyOptions {
  /** Include explicit '+' or '-' prefix. Defaults to false (negative always shows '-'). */
  showSign?: boolean;
  /** 'auto' omits '.00' for whole major units; 'always' includes '.00'; 'never' drops decimals. */
  showDecimals?: 'auto' | 'always' | 'never';
  /** Currency symbol prefix. Defaults to active currency symbol. */
  currencySymbol?: string;
  /** Digit grouping format. Defaults to active currency grouping. */
  grouping?: NumberGrouping;
  /** Minor decimal places (0 or 2). Defaults to active currency minorDecimals. */
  minorDecimals?: 0 | 2;
}

/**
 * Formats a non-negative integer in Indian digit grouping (e.g. 124500 -> "1,24,500").
 */
export function formatIndianInteger(value: number): string {
  const digits = Math.trunc(Math.abs(value)).toString();
  if (digits.length <= 3) {
    return digits;
  }

  const lastThree = digits.slice(-3);
  const leading = digits.slice(0, -3);
  const groupedLeading = leading.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${groupedLeading},${lastThree}`;
}

/**
 * Formats a non-negative integer in standard 3-digit comma grouping (e.g. 1245000 -> "1,245,000").
 */
export function formatStandardInteger(value: number): string {
  const digits = Math.trunc(Math.abs(value)).toString();
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatIntegerWithGrouping(value: number, grouping: NumberGrouping): string {
  return grouping === 'standard' ? formatStandardInteger(value) : formatIndianInteger(value);
}

/**
 * Formats integer minor units using configured or explicit currency symbol, decimals, and grouping.
 * Uses pure integer math so floating-point artifacts never appear.
 */
export function formatMoney(amountMinor: number, options: FormatMoneyOptions = {}): string {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new RangeError(`Expected safe integer minor units, received ${amountMinor}`);
  }

  const active = activeCurrencyConfig;
  const {
    showSign = false,
    showDecimals = 'auto',
    currencySymbol = active.symbol,
    grouping = active.grouping,
    minorDecimals = active.minorDecimals,
  } = options;

  const isNegative = amountMinor < 0;
  const absMinor = Math.abs(amountMinor);

  const major = minorDecimals === 0 ? absMinor : Math.trunc(absMinor / 100);
  const frac = minorDecimals === 0 ? 0 : absMinor % 100;

  const integerPart = formatIntegerWithGrouping(major, grouping);
  let decimalPart = '';

  if (minorDecimals > 0) {
    if (showDecimals === 'always') {
      decimalPart = `.${frac.toString().padStart(2, '0')}`;
    } else if (showDecimals === 'auto' && frac !== 0) {
      decimalPart = `.${frac.toString().padStart(2, '0')}`;
    }
  }

  let sign = '';
  if (isNegative) {
    sign = '-';
  } else if (showSign && amountMinor > 0) {
    sign = '+';
  }

  return `${sign}${currencySymbol}${integerPart}${decimalPart}`;
}

export interface ParseMoneyOptions {
  minorDecimals?: 0 | 2;
  currencySymbol?: string;
}

/**
 * Parses a decimal currency string (e.g. "250", "1,24,500.5", "₹49.99", "$49.99") into integer minor units.
 * Returns null if the input is empty or not a valid non-negative monetary amount.
 */
export function parseDecimalToMinor(raw: string, options: ParseMoneyOptions = {}): number | null {
  const minorDecimals = options.minorDecimals ?? 2;
  let cleaned = raw.trim().replace(/[\s,]/g, '');
  if (!cleaned) {
    return null;
  }

  const symbolToken = options.currencySymbol?.trim();
  if (symbolToken && symbolToken.length > 0) {
    if (cleaned.startsWith(symbolToken)) {
      cleaned = cleaned.slice(symbolToken.length);
    }
    if (cleaned.endsWith(symbolToken)) {
      cleaned = cleaned.slice(0, -symbolToken.length);
    }
  }

  cleaned = cleaned.replace(/[₹$€£¥]/g, '').trim();
  if (!cleaned) {
    return null;
  }

  if (minorDecimals === 0) {
    if (!/^\d+$/.test(cleaned)) {
      return null;
    }
    const whole = Number.parseInt(cleaned, 10);
    return Number.isSafeInteger(whole) ? whole : null;
  }

  const match = /^(\d+)(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!match) {
    return null;
  }

  const majorPart = match[1];
  const fracRaw = match[2] ?? '';
  const major = Number.parseInt(majorPart, 10);
  const frac =
    fracRaw.length === 0
      ? 0
      : fracRaw.length === 1
        ? Number.parseInt(fracRaw, 10) * 10
        : Number.parseInt(fracRaw, 10);

  const minor = major * 100 + frac;
  return Number.isSafeInteger(minor) ? minor : null;
}

/**
 * Parses user money input using the active runtime currency configuration.
 */
export function parseMoneyInputToMinor(raw: string): number | null {
  const active = activeCurrencyConfig;
  return parseDecimalToMinor(raw, {
    minorDecimals: active.minorDecimals,
    currencySymbol: active.symbol,
  });
}

/**
 * Parses a user-entered 2-decimal rupee string (e.g. "250", "1,24,500.5", "₹49.99") into integer paise.
 * Kept for backwards compatibility alongside parseDecimalToMinor / parseMoneyInputToMinor.
 */
export function parseRupeesToMinor(raw: string): number | null {
  return parseDecimalToMinor(raw, { minorDecimals: 2, currencySymbol: '₹' });
}

/**
 * Sums integer minor units safely without float conversion.
 */
export function sumMinor(amounts: readonly number[]): number {
  let total = 0;
  for (const amount of amounts) {
    if (!Number.isSafeInteger(amount)) {
      throw new RangeError(`Expected safe integer minor units, received ${amount}`);
    }
    total += amount;
  }
  return total;
}
