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
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
---

# Module: `export`

> Back to [[Home]]

## Purpose
Handles RFC-4180 CSV export, full JSON backup export (`BACKUP_VERSION = 1`), Zod + cross-table FK-validated dry-run restore preview, transactional database restore, orphaned attachment cleanup, and monthly local backup reminder checks.

## Key Files
- `src/modules/export/index.ts`
- `src/modules/export/manifest.ts`
- `src/modules/export/repo.ts`
- `src/modules/export/schema.ts`
- `src/modules/export/serializer.ts` (`validateBackupReferences`, `toPortableAttachmentKey`)
- `src/modules/export/service.ts` (`cleanupUnusedReceiptFiles`)
- `src/modules/export/ui/ExportImportScreen.tsx`

## Known Scalability & Quality Notes
- **Modular backup extension (implemented in Phase 8)**: `export` now queries `moduleRegistry.getBackupTableContributors()` to export/validate/restore `moduleTables` (such as [[modules/tags|tags]]) without importing module internals, and calls `refreshSearchIndex()` after restore.
- **Restore safety & portability (Phase 7)**: `validateAndSummarizeBackup()` validates cross-table FK references before restore and normalizes attachment URIs to `attachments/<ULID>.<ext>`.
- Receipt binary archiving (ZIP) remains an optional follow-up.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]], [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-27-phase-8-implementation]]
