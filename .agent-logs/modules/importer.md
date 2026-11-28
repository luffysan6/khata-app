---
type: module
module: importer
status: active
tags:
  - module
  - importer
  - csv
related:
  - "[[Home]]"
  - "[[decisions/ADR-0006-phase9-splits-importer-currency]]"
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `importer`

> Back to [[Home]]

## Purpose
Provides an offline-only statement importer (`/import`) supporting `.csv` files (with column auto-detection and `CsvColumnMapSheet` override) and pasted bank/UPI SMS lines. Classifies rows via `parser` (`loadParserContext()` + `runParserPipeline()`), flags ±24h duplicate transactions on the target account, and inserts verified rows in one synchronous SQLite transaction (`source: 'import'`) with coalesced `EventBus` refreshes.

## Key Files
- `src/modules/importer/{csv,sms-parser,dedup,repo,service,manifest,index,schema}.ts`
- `src/modules/importer/hooks/useImporterController.ts`
- `src/modules/importer/ui/ImporterScreen.tsx` (153 lines), `components/{ImportPreviewRow,ImporterSourcePanel}.tsx`, `sheets/CsvColumnMapSheet.tsx`, `src/app/import.tsx`

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0006-phase9-splits-importer-currency]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-phase-9-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]
