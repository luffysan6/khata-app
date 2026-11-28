import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { recordDiagnostic } from '@/core';
import { getActiveAccounts, type AccountRow } from '@/modules/accounts';
import { getActiveCategories, type CategoryRow } from '@/modules/categories';
import type { CsvColumnMapping } from '../csv';
import type { ImportCandidateItem } from '../schema';
import {
  buildCsvImportPreview,
  buildPastedTextImportPreview,
  commitImportCandidates,
  pickStatementCsvFile,
} from '../service';

export type ImporterMode = 'paste' | 'csv';

export function useImporterController() {
  const [mode, setMode] = useState<ImporterMode>('paste');
  const [accounts, setAccounts] = useState<AccountRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [accountId, setAccountId] = useState('');

  const [rawText, setRawText] = useState('');
  const [csvName, setCsvName] = useState<string | null>(null);
  const [csvText, setCsvText] = useState<string | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvMapping, setCsvMapping] = useState<CsvColumnMapping | null>(null);

  const [candidates, setCandidates] = useState<ImportCandidateItem[]>([]);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [accountPickerOpen, setAccountPickerOpen] = useState(false);
  const [columnSheetOpen, setColumnSheetOpen] = useState(false);
  const [pickingCandidateKey, setPickingCandidateKey] = useState<string | null>(null);

  const loadMeta = useCallback(async () => {
    try {
      const [accs, cats] = await Promise.all([getActiveAccounts(), getActiveCategories()]);
      setAccounts(accs);
      setCategories(cats);
      setAccountId((prev) => (prev && accs.some((a) => a.id === prev) ? prev : accs[0]?.id ?? ''));
      setErrorMessage(null);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('importer.load', err));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMeta();
    }, [loadMeta])
  );

  const selectedCount = useMemo(
    () => candidates.filter((c) => c.selected).length,
    [candidates]
  );

  const duplicateCount = useMemo(
    () => candidates.filter((c) => c.isDuplicate).length,
    [candidates]
  );

  const handleParsePaste = useCallback(async () => {
    if (!accountId) {
      setErrorMessage('Select a target account first');
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const items = await buildPastedTextImportPreview(rawText, accountId);
      setCandidates(items);
      if (items.length === 0) {
        setStatusMessage('No transactions detected in pasted text');
      }
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('importer.parsePaste', err));
    } finally {
      setBusy(false);
    }
  }, [accountId, rawText]);

  const handlePickCsv = useCallback(async () => {
    if (!accountId) {
      setErrorMessage('Select a target account first');
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const picked = await pickStatementCsvFile();
      if (!picked) {
        return;
      }
      const preview = await buildCsvImportPreview(picked.content, accountId);
      setCsvName(picked.name);
      setCsvText(picked.content);
      setCsvHeaders(preview.grid[0] ?? []);
      setCsvMapping(preview.mapping);
      setCandidates(preview.candidates);
      if (preview.candidates.length === 0) {
        setStatusMessage('No valid rows found with the detected columns — try adjusting columns');
      }
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('importer.pickCsv', err));
    } finally {
      setBusy(false);
    }
  }, [accountId]);

  const handleChangeCsvMapping = useCallback(
    async (nextMapping: CsvColumnMapping) => {
      setCsvMapping(nextMapping);
      if (!csvText || !accountId) {
        return;
      }
      setBusy(true);
      setErrorMessage(null);
      try {
        const preview = await buildCsvImportPreview(csvText, accountId, nextMapping);
        setCandidates(preview.candidates);
      } catch (err: unknown) {
        setErrorMessage(recordDiagnostic('importer.remapCsv', err));
      } finally {
        setBusy(false);
      }
    },
    [accountId, csvText]
  );

  const toggleCandidateSelect = useCallback((key: string) => {
    setCandidates((prev) =>
      prev.map((item) => (item.key === key ? { ...item, selected: !item.selected } : item))
    );
  }, []);

  const assignCategory = useCallback(
    (key: string, catId: string) => {
      const cat = categories.find((c) => c.id === catId) ?? null;
      setCandidates((prev) =>
        prev.map((item) =>
          item.key === key
            ? {
                ...item,
                categoryId: cat?.id ?? null,
                categoryName: cat?.name ?? null,
                categoryColor: cat?.color ?? null,
                needsReview: cat === null,
              }
            : item
        )
      );
    },
    [categories]
  );

  const handleCommit = useCallback(async () => {
    if (!accountId || selectedCount === 0) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    try {
      const count = await commitImportCandidates(accountId, candidates);
      setStatusMessage(`Imported ${count} transaction${count === 1 ? '' : 's'}`);
      setCandidates([]);
      if (mode === 'paste') {
        setRawText('');
      }
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('importer.commit', err));
    } finally {
      setBusy(false);
    }
  }, [accountId, candidates, mode, selectedCount]);

  return {
    mode,
    setMode,
    accounts,
    categories,
    accountId,
    setAccountId,
    rawText,
    setRawText,
    csvName,
    csvHeaders,
    csvMapping,
    candidates,
    selectedCount,
    duplicateCount,
    busy,
    statusMessage,
    errorMessage,
    accountPickerOpen,
    setAccountPickerOpen,
    columnSheetOpen,
    setColumnSheetOpen,
    pickingCandidateKey,
    setPickingCandidateKey,
    handleParsePaste,
    handlePickCsv,
    handleChangeCsvMapping,
    toggleCandidateSelect,
    assignCategory,
    handleCommit,
  };
}
