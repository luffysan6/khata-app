import { formatDayHeader, nowMs, toDayKey } from '@/core/dates';
import type { LedgerTransactionItem } from './schema';

export type LedgerListRow =
  | { kind: 'header'; key: string; title: string }
  | { kind: 'tx'; key: string; item: LedgerTransactionItem };

/**
 * Groups sorted transactions (newest-first) into flat day-header + transaction rows for FlashList.
 */
export function buildLedgerListItems(
  items: readonly LedgerTransactionItem[],
  referenceMs: number = nowMs()
): LedgerListRow[] {
  const rows: LedgerListRow[] = [];
  let currentDayKey: string | null = null;

  for (const item of items) {
    const dayKey = toDayKey(item.occurredAt);
    if (dayKey !== currentDayKey) {
      currentDayKey = dayKey;
      rows.push({
        kind: 'header',
        key: `hdr:${dayKey}`,
        title: formatDayHeader(item.occurredAt, referenceMs),
      });
    }
    rows.push({
      kind: 'tx',
      key: `tx:${item.id}`,
      item,
    });
  }

  return rows;
}
