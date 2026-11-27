import { describe, expect, it } from 'vitest';

import { advanceDueDate, collectDueOccurrences } from '@/modules/recurring/schedule';

describe('recurring schedule calculations', () => {
  it('advances weekly, monthly, and yearly due dates', () => {
    const start = new Date(2026, 0, 15, 9, 0, 0).getTime();
    const weekly = new Date(advanceDueDate(start, 'weekly'));
    const monthly = new Date(advanceDueDate(start, 'monthly'));
    const yearly = new Date(advanceDueDate(start, 'yearly'));

    expect(weekly.getDate()).toBe(22);
    expect(monthly.getMonth()).toBe(1); // Feb
    expect(monthly.getDate()).toBe(15);
    expect(yearly.getFullYear()).toBe(2027);
  });

  it('clamps month-end dates sensibly (Jan 31 -> Feb 28)', () => {
    const jan31 = new Date(2026, 0, 31, 10, 0, 0).getTime();
    const next = new Date(advanceDueDate(jan31, 'monthly'));
    expect(next.getMonth()).toBe(1);
    expect(next.getDate()).toBe(28);
  });

  it('collects missed due occurrences and advances nextDue past referenceMs', () => {
    const firstDue = new Date(2026, 10, 1, 9, 0, 0).getTime();
    const now = new Date(2026, 10, 16, 10, 0, 0).getTime();

    const { dueTimestamps, nextDueAfter } = collectDueOccurrences(
      firstDue,
      'weekly',
      now
    );

    // Nov 1, Nov 8, Nov 15 are <= Nov 16; next due is Nov 22.
    expect(dueTimestamps.map((t) => new Date(t).getDate())).toEqual([1, 8, 15]);
    expect(new Date(nextDueAfter).getDate()).toBe(22);
    expect(nextDueAfter).toBeGreaterThan(now);
  });

  it('caps catch-up occurrences while advancing nextDueAfter into the future', () => {
    const longAgo = new Date(2025, 0, 1, 9, 0, 0).getTime();
    const now = new Date(2026, 10, 26, 12, 0, 0).getTime();

    const { dueTimestamps, nextDueAfter } = collectDueOccurrences(
      longAgo,
      'monthly',
      now,
      6
    );

    expect(dueTimestamps).toHaveLength(6);
    expect(nextDueAfter).toBeGreaterThan(now);
  });
});
