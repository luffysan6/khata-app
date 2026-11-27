export const IMPORT_DEDUP_WINDOW_MS = 24 * 60 * 60 * 1000;

export interface ExistingTransactionFingerprint {
  id: string;
  type: 'expense' | 'income' | 'transfer';
  amountMinor: number;
  occurredAt: number;
  note: string;
}

export interface DeduplicatableImportRow {
  type: 'expense' | 'income';
  amountMinor: number;
  occurredAt: number;
}

export interface DedupMatchResult {
  isDuplicate: boolean;
  matchedExistingId: string | null;
}

/**
 * Matches candidate import rows deterministically against existing transactions on the target account
 * within +-24 hours having identical type and minor-unit amount.
 */
export function matchDuplicatesAgainstExisting<T extends DeduplicatableImportRow>(
  candidates: readonly T[],
  existing: readonly ExistingTransactionFingerprint[],
  windowMs: number = IMPORT_DEDUP_WINDOW_MS
): DedupMatchResult[] {
  const usedExistingIds = new Set<string>();

  return candidates.map((candidate) => {
    const match = existing.find(
      (tx) =>
        !usedExistingIds.has(tx.id) &&
        tx.type === candidate.type &&
        tx.amountMinor === candidate.amountMinor &&
        Math.abs(tx.occurredAt - candidate.occurredAt) <= windowMs
    );

    if (!match) {
      return { isDuplicate: false, matchedExistingId: null };
    }

    usedExistingIds.add(match.id);
    return { isDuplicate: true, matchedExistingId: match.id };
  });
}
