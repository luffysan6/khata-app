import { parseDecimalToMinor } from '@/core/money';

export interface CsvColumnMapping {
  hasHeader: boolean;
  dateColumn: number;
  descriptionColumn: number;
  debitColumn: number | null;
  creditColumn: number | null;
  amountColumn: number | null;
}

export interface ParsedStatementDraft {
  sourceIndex: number;
  rawText: string;
  occurredAt: number;
  type: 'expense' | 'income';
  amountMinor: number;
  description: string;
}

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/**
 * Parses an RFC-4180 CSV document into a 2D array of string cells cleanly.
 */
export function parseCsvGrid(rawInput: string): string[][] {
  const text = rawInput.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') {
        i += 1;
      }
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }

  return rows;
}

/**
 * Parses common bank CSV/SMS dates into noon local epoch milliseconds.
 */
export function parseFlexibleDateMs(rawDate: string): number | null {
  const cleaned = rawDate.trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return null;
  }

  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:\s.*|T.*)?$/.exec(cleaned);
  if (isoMatch) {
    const y = Number.parseInt(isoMatch[1], 10);
    const m = Number.parseInt(isoMatch[2], 10) - 1;
    const d = Number.parseInt(isoMatch[3], 10);
    return buildSafeNoonDateMs(y, m, d);
  }

  const dmyMatch = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})(?:\s.*)?$/.exec(cleaned);
  if (dmyMatch) {
    const first = Number.parseInt(dmyMatch[1], 10);
    const second = Number.parseInt(dmyMatch[2], 10);
    let year = Number.parseInt(dmyMatch[3], 10);
    if (year < 100) {
      year += 2000;
    }
    // Prefer DD/MM ordering unless middle token exceeds 12 (US MM/DD fallback)
    const day = second > 12 ? second : first;
    const monthIndex = (second > 12 ? first : second) - 1;
    return buildSafeNoonDateMs(year, monthIndex, day);
  }

  const namedMonthMatch = /^(\d{1,2})[\s-]+([a-zA-Z]{3,9})[\s,-]+(\d{2,4})$/.exec(cleaned);
  if (namedMonthMatch) {
    const day = Number.parseInt(namedMonthMatch[1], 10);
    const monthIndex = MONTH_MAP[namedMonthMatch[2].toLowerCase()];
    let year = Number.parseInt(namedMonthMatch[3], 10);
    if (year < 100) {
      year += 2000;
    }
    if (monthIndex !== undefined) {
      return buildSafeNoonDateMs(year, monthIndex, day);
    }
  }

  return null;
}

function buildSafeNoonDateMs(year: number, monthIndex: number, day: number): number | null {
  if (year < 2000 || year > 2100 || monthIndex < 0 || monthIndex > 11 || day < 1 || day > 31) {
    return null;
  }
  const dt = new Date(year, monthIndex, day, 12, 0, 0, 0);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== monthIndex ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return dt.getTime();
}

/**
 * Heuristically infers column indices for common Indian and international bank statement CSV headers.
 */
export function inferCsvColumnMapping(firstRow: readonly string[]): CsvColumnMapping {
  const lower = firstRow.map((h) => h.toLowerCase());
  const looksLikeHeader = lower.some((h) =>
    /(date|desc|narration|particular|remark|debit|credit|withdrawal|deposit|amount)/.test(h)
  );

  if (!looksLikeHeader) {
    return {
      hasHeader: false,
      dateColumn: 0,
      descriptionColumn: firstRow.length > 1 ? 1 : 0,
      debitColumn: firstRow.length >= 4 ? 2 : null,
      creditColumn: firstRow.length >= 4 ? 3 : null,
      amountColumn: firstRow.length < 4 && firstRow.length >= 3 ? 2 : null,
    };
  }

  const findIndex = (re: RegExp, excludeIndex: number = -1): number | null => {
    const idx = lower.findIndex((h, i) => i !== excludeIndex && re.test(h));
    return idx === -1 ? null : idx;
  };

  const dateColumn = findIndex(/^(txn\s*)?date|transaction\s*date|value\s*date|posted/) ?? 0;
  const descriptionColumn =
    findIndex(/description|narration|particular|details|memo|merchant|note|remark/, dateColumn) ??
    Math.min(1, Math.max(0, firstRow.length - 1));
  const debitColumn = findIndex(/debit|withdrawal|dr\b|outflow|spent/);
  const creditColumn = findIndex(/credit|deposit|cr\b|inflow|received/);
  const amountColumn =
    debitColumn === null && creditColumn === null
      ? findIndex(/amount|value/, dateColumn)
      : findIndex(/^amount$/);

  return {
    hasHeader: true,
    dateColumn,
    descriptionColumn,
    debitColumn,
    creditColumn,
    amountColumn,
  };
}

function parseUnsignedCellMinor(rawCell: string, minorDecimals: 0 | 2): number | null {
  const cleaned = rawCell.replace(/\b(?:CR|DR|INR|USD|EUR|GBP|RS\.?)\b/gi, '').trim();
  const unsigned = cleaned.replace(/^[-+]+/, '').trim();
  if (!unsigned) {
    return null;
  }
  const parsed = parseDecimalToMinor(unsigned, { minorDecimals });
  return parsed !== null && parsed > 0 ? parsed : null;
}

/**
 * Extracts normalized transaction draft rows from parsed CSV cells using column mapping.
 */
export function parseCsvToDraftRows(
  grid: readonly (readonly string[])[],
  mapping: CsvColumnMapping,
  minorDecimals: 0 | 2 = 2,
  referenceMs: number = Date.now()
): ParsedStatementDraft[] {
  const startRow = mapping.hasHeader ? 1 : 0;
  const results: ParsedStatementDraft[] = [];

  for (let i = startRow; i < grid.length; i += 1) {
    const cells = grid[i];
    if (!cells || cells.length === 0) {
      continue;
    }

    const rawDate = cells[mapping.dateColumn] ?? '';
    const occurredAt = parseFlexibleDateMs(rawDate) ?? referenceMs;
    const rawDesc = (cells[mapping.descriptionColumn] ?? '').trim();

    let resolvedType: 'expense' | 'income' | null = null;
    let amountMinor: number | null = null;

    if (mapping.debitColumn !== null) {
      const debitVal = parseUnsignedCellMinor(cells[mapping.debitColumn] ?? '', minorDecimals);
      if (debitVal !== null) {
        resolvedType = 'expense';
        amountMinor = debitVal;
      }
    }

    if (amountMinor === null && mapping.creditColumn !== null) {
      const creditVal = parseUnsignedCellMinor(cells[mapping.creditColumn] ?? '', minorDecimals);
      if (creditVal !== null) {
        resolvedType = 'income';
        amountMinor = creditVal;
      }
    }

    if (amountMinor === null && mapping.amountColumn !== null) {
      const rawAmt = (cells[mapping.amountColumn] ?? '').trim();
      const isCreditMarker = /^\+|(?:\bcr\b)/i.test(rawAmt);
      const isDebitMarker = /^-|(?:\bdr\b)/i.test(rawAmt);
      const val = parseUnsignedCellMinor(rawAmt, minorDecimals);
      if (val !== null) {
        resolvedType = isCreditMarker ? 'income' : isDebitMarker ? 'expense' : 'expense';
        amountMinor = val;
      }
    }

    if (amountMinor === null || amountMinor <= 0 || !resolvedType) {
      continue;
    }

    results.push({
      sourceIndex: i,
      rawText: cells.join(', '),
      occurredAt,
      type: resolvedType,
      amountMinor,
      description: rawDesc || 'Imported entry',
    });
  }

  return results;
}
