import { addMonths, addWeeks, addYears } from 'date-fns';

export type RecurringInterval = 'weekly' | 'monthly' | 'yearly';

/**
 * Advances a due timestamp by one recurring interval.
 */
export function advanceDueDate(dueMs: number, interval: RecurringInterval): number {
  const date = new Date(dueMs);
  if (interval === 'weekly') {
    return addWeeks(date, 1).getTime();
  }
  if (interval === 'monthly') {
    return addMonths(date, 1).getTime();
  }
  return addYears(date, 1).getTime();
}

/**
 * Collects all occurrence timestamps <= upToMs starting at nextDueMs,
 * and returns the next future due timestamp > upToMs.
 * Caps catch-up occurrences at maxOccurrences to avoid flooding after long dormancy.
 */
export function collectDueOccurrences(
  nextDueMs: number,
  interval: RecurringInterval,
  upToMs: number,
  maxOccurrences: number = 12
): { dueTimestamps: number[]; nextDueAfter: number } {
  const dueTimestamps: number[] = [];
  let cursor = nextDueMs;

  while (cursor <= upToMs && dueTimestamps.length < maxOccurrences) {
    dueTimestamps.push(cursor);
    cursor = advanceDueDate(cursor, interval);
  }

  // If capped while still behind upToMs, fast-forward cursor past upToMs.
  while (cursor <= upToMs) {
    cursor = advanceDueDate(cursor, interval);
  }

  return {
    dueTimestamps,
    nextDueAfter: cursor,
  };
}
