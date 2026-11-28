---
type: module
module: export
status: active
tags:
  - module
  - export
  - backup
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]]"
  - "[[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]"
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `export`

> Back to [[Home]]

## Purpose
Handles RFC-4180 CSV export, full portable ZIP (`backup.json` + `attachments/` binaries) and JSON backup export (`BACKUP_VERSION = 1`), Zod + cross-table FK-validated dry-run restore preview (including receipt count), transactional database & receipt binary restore, orphaned attachment cleanup, and monthly local backup reminder checks.

## Key Files
- `src/modules/export/index.ts`, `manifest.ts` (contributes `BackupReminderBanner` to `ledger.top`), `repo.ts` (sync `db.transaction` restore), `schema.ts`, `serializer.ts` (`parseAndSummarizeBackupBytes`), `service.ts` (`exportZipBackup`, `pickAndDryRunBackupImport`, `commitBackupRestore`, `cleanupUnusedReceiptFiles`)
- `src/modules/export/zip.ts` (zero-dependency PKZIP builder & STORE/RFC-1951 DEFLATE reader with CRC-32)
- `src/modules/export/hooks/useExportImportController.ts`
- `src/modules/export/ui/{ExportImportScreen,BackupReminderBanner}.tsx` & `src/modules/export/ui/sheets/BackupDryRunSheet.tsx`

## Known Scalability & Quality Notes
- **Portable ZIP Backup & Restore**: `exportZipBackup()` packages `backup.json` + managed receipt binaries under `attachments/`, and `commitBackupRestore()` restores attachments safely back into managed storage before setting timestamps.
- **Sync `db.transaction` fix**: Converted `restoreBackupPayload` (`repo.ts`) from async transaction awaits to synchronous `.run()` operations so Expo SQLite commits atomically.
- **Banner slot decoupling**: Moved the monthly backup reminder out of `LedgerScreen.tsx` into `BackupReminderBanner` contributed via `exportModuleManifest.bannerContributors` (`ledger.top`), and split `ExportImportScreen` via `useExportImportController` & `BackupDryRunSheet` (172 lines).

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]], [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]], [[sessions/2026-11-28-02-branding-khata-name-and-icon]]
