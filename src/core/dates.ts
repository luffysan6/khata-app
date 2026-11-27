import {
  endOfDay,
  endOfMonth,
  format,
  isSameDay,
  startOfDay,
  startOfMonth,
  subDays,
} from 'date-fns';

/**
 * Returns the current UTC epoch timestamp in milliseconds.
 */
export function nowMs(): number {
  return Date.now();
}

export function startOfDayMs(epochMs: number): number {
  return startOfDay(epochMs).getTime();
}

export function endOfDayMs(epochMs: number): number {
  return endOfDay(epochMs).getTime();
}

export function startOfMonthMs(epochMs: number): number {
  return startOfMonth(epochMs).getTime();
}

export function endOfMonthMs(epochMs: number): number {
  return endOfMonth(epochMs).getTime();
}

/**
 * Produces a stable local calendar day key ("yyyy-MM-dd") for grouping ledger rows.
 */
export function toDayKey(epochMs: number): string {
  return format(epochMs, 'yyyy-MM-dd');
}

/**
 * Formats a ledger day section header ("Today", "Yesterday", or "Thu, 26 Nov").
 */
export function formatDayHeader(epochMs: number, referenceMs: number = Date.now()): string {
  const target = new Date(epochMs);
  const reference = new Date(referenceMs);

  if (isSameDay(target, reference)) {
    return 'Today';
  }
  if (isSameDay(target, subDays(reference, 1))) {
    return 'Yesterday';
  }
  if (target.getFullYear() === reference.getFullYear()) {
    return format(target, 'EEE, d MMM');
  }
  return format(target, 'EEE, d MMM yyyy');
}

/**
 * Formats a compact time string for transaction rows.
 */
export function formatTime(epochMs: number): string {
  return format(epochMs, 'h:mm a');
}

/**
 * Formats a month label for ledger and budget headers.
 */
export function formatMonthLabel(epochMs: number): string {
  return format(epochMs, 'MMMM yyyy');
}
