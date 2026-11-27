import {
  formatIntegerWithGrouping,
  getActiveCurrencyConfig,
  parseDecimalToMinor,
  type NumberGrouping,
} from '../money';

export type KeypadKey =
  | '0'
  | '1'
  | '2'
  | '3'
  | '4'
  | '5'
  | '6'
  | '7'
  | '8'
  | '9'
  | '.'
  | 'backspace';

const MAX_INTEGER_DIGITS = 8;

/**
 * Pure state transition for custom numeric keypad amount entry.
 */
export function applyKeypadKey(
  current: string,
  key: KeypadKey,
  minorDecimals: 0 | 2 = getActiveCurrencyConfig().minorDecimals
): string {
  if (key === 'backspace') {
    return current.slice(0, -1);
  }

  if (key === '.') {
    if (minorDecimals === 0 || current.includes('.')) {
      return current;
    }
    return current.length === 0 ? '0.' : `${current}.`;
  }

  const dotIndex = current.indexOf('.');
  if (dotIndex !== -1) {
    const decimals = current.slice(dotIndex + 1);
    if (decimals.length >= minorDecimals) {
      return current;
    }
    return `${current}${key}`;
  }

  if (current === '0') {
    return key;
  }

  if (current.length >= MAX_INTEGER_DIGITS) {
    return current;
  }

  return `${current}${key}`;
}

/**
 * Formats an in-progress keypad string using configured digit grouping while preserving trailing decimals.
 */
export function formatLiveAmountDisplay(
  raw: string,
  symbol: string = getActiveCurrencyConfig().symbol,
  grouping: NumberGrouping = getActiveCurrencyConfig().grouping
): string {
  if (!raw) {
    return `${symbol}0`;
  }

  const dotIndex = raw.indexOf('.');
  if (dotIndex === -1) {
    const intVal = Number.parseInt(raw, 10);
    return `${symbol}${formatIntegerWithGrouping(Number.isFinite(intVal) ? intVal : 0, grouping)}`;
  }

  const intStr = raw.slice(0, dotIndex);
  const decStr = raw.slice(dotIndex + 1);
  const intVal = intStr.length > 0 ? Number.parseInt(intStr, 10) : 0;
  return `${symbol}${formatIntegerWithGrouping(Number.isFinite(intVal) ? intVal : 0, grouping)}.${decStr}`;
}

/**
 * Converts integer minor units back to a clean editable keypad string.
 */
export function minorToKeypadString(
  amountMinor: number,
  minorDecimals: 0 | 2 = getActiveCurrencyConfig().minorDecimals
): string {
  if (amountMinor <= 0) {
    return '';
  }
  if (minorDecimals === 0) {
    return String(Math.trunc(amountMinor));
  }
  const major = Math.trunc(amountMinor / 100);
  const frac = amountMinor % 100;
  if (frac === 0) {
    return String(major);
  }
  return `${major}.${frac.toString().padStart(2, '0').replace(/0$/, '')}`;
}

export function keypadStringToMinor(
  raw: string,
  minorDecimals: 0 | 2 = getActiveCurrencyConfig().minorDecimals
): number {
  return parseDecimalToMinor(raw, { minorDecimals }) ?? 0;
}
