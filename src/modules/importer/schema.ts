import type { CsvColumnMapping } from './csv';

export interface ImportCandidateItem {
  key: string;
  occurredAt: number;
  type: 'expense' | 'income';
  amountMinor: number;
  accountId: string;
  categoryId: string | null;
  categoryName: string | null;
  categoryColor: string | null;
  note: string;
  needsReview: boolean;
  isDuplicate: boolean;
  matchedExistingId: string | null;
  selected: boolean;
}

export interface CsvImportPreview {
  grid: string[][];
  mapping: CsvColumnMapping;
  candidates: ImportCandidateItem[];
}
