import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { recordDiagnostic } from '@/core';
import { getLastExportedAt } from '@/modules/settings';
import type { BackupPayload, ImportDryRunSummary } from '../schema';
import {
  cleanupUnusedReceiptFiles,
  commitBackupRestore,
  exportCsvTransactions,
  exportJsonBackup,
  exportZipBackup,
  pickAndDryRunBackupImport,
} from '../service';

export function useExportImportController() {
  const [lastExportedAt, setLastExportedAt] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [dryRunPayload, setDryRunPayload] = useState<BackupPayload | null>(null);
  const [dryRunSummary, setDryRunSummary] = useState<ImportDryRunSummary | null>(null);
  const [dryRunAttachments, setDryRunAttachments] = useState<
    Record<string, Uint8Array> | undefined
  >(undefined);

  const loadMeta = useCallback(async () => {
    try {
      const ts = await getLastExportedAt();
      setLastExportedAt(ts);
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('export.loadMeta', err));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadMeta();
    }, [loadMeta])
  );

  const runAction = useCallback(
    async (fn: () => Promise<void>) => {
      if (busy) {
        return;
      }
      setBusy(true);
      setErrorMessage(null);
      setStatusMessage(null);
      try {
        await fn();
      } catch (err: unknown) {
        setErrorMessage(recordDiagnostic('export.action', err));
      } finally {
        setBusy(false);
      }
    },
    [busy]
  );

  const handleExportZip = useCallback(
    () =>
      runAction(async () => {
        const { exportedAt, attachmentCount } = await exportZipBackup();
        setLastExportedAt(exportedAt);
        setStatusMessage(
          attachmentCount === 0
            ? 'Full ZIP archive shared'
            : `ZIP archive shared with ${attachmentCount} ${attachmentCount === 1 ? 'receipt' : 'receipts'}`
        );
      }),
    [runAction]
  );

  const handleExportJson = useCallback(
    () =>
      runAction(async () => {
        const ts = await exportJsonBackup();
        setLastExportedAt(ts);
        setStatusMessage('JSON backup shared');
      }),
    [runAction]
  );

  const handleExportCsv = useCallback(
    () =>
      runAction(async () => {
        await exportCsvTransactions();
        setStatusMessage('CSV exported');
      }),
    [runAction]
  );

  const handlePickImport = useCallback(
    () =>
      runAction(async () => {
        const res = await pickAndDryRunBackupImport();
        if (!res) {
          return;
        }
        if (!res.ok) {
          setErrorMessage(res.error);
          return;
        }
        setDryRunPayload(res.payload);
        setDryRunSummary(res.summary);
        setDryRunAttachments(res.bundledAttachments);
      }),
    [runAction]
  );

  const handleCleanupAttachments = useCallback(
    () =>
      runAction(async () => {
        const removed = await cleanupUnusedReceiptFiles();
        setStatusMessage(
          removed === 0
            ? 'No unused receipt files'
            : `Removed ${removed} unused receipt ${removed === 1 ? 'file' : 'files'}`
        );
      }),
    [runAction]
  );

  const clearDryRun = useCallback(() => {
    setDryRunPayload(null);
    setDryRunSummary(null);
    setDryRunAttachments(undefined);
  }, []);

  const handleCommitRestore = useCallback(async () => {
    if (!dryRunPayload || busy) {
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    try {
      await commitBackupRestore(dryRunPayload, dryRunAttachments);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch((err) => {
        recordDiagnostic('export.haptics', err);
      });
      clearDryRun();
      setStatusMessage('Backup restored');
    } catch (err: unknown) {
      setErrorMessage(recordDiagnostic('export.restore', err));
    } finally {
      setBusy(false);
    }
  }, [busy, clearDryRun, dryRunAttachments, dryRunPayload]);

  return {
    lastExportedAt,
    busy,
    statusMessage,
    errorMessage,
    dryRunSummary,
    handleExportZip,
    handleExportJson,
    handleExportCsv,
    handlePickImport,
    handleCleanupAttachments,
    clearDryRun,
    handleCommitRestore,
  };
}
