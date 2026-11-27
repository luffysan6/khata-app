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
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
---

# Module: `importer`

> Back to [[Home]]

## Purpose
Provides an offline-only statement importer (`/import`) supporting `.csv` files (with column auto-detection and `CsvColumnMapSheet` override) and pasted bank/UPI SMS lines. Classifies rows via `parser` (`loadParserContext()` + `runParserPipeline()`), flags ±24h duplicate transactions on the target account, and inserts verified rows in one SQLite transaction (`source: 'import'`) with coalesced `EventBus` refreshes.

## Key Files
- `src/modules/importer/csv.ts` (RFC-4180 parser, flexible date parser, header inference)
- `src/modules/importer/sms-parser.ts` (multi-line bank/UPI SMS extractor)
- `src/modules/importer/dedup.ts` (`matchDuplicatesAgainstExisting`)
- `src/modules/importer/repo.ts` (bounded ±24h lookup + batch insert + `refreshSearchIndex()`)
- `src/modules/importer/service.ts`, `manifest.ts`, `index.ts`, `schema.ts`
- `src/modules/importer/ui/ImporterScreen.tsx`, `components/ImportPreviewRow.tsx`, `sheets/CsvColumnMapSheet.tsx`, `src/app/import.tsx`

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0006-phase9-splits-importer-currency]]
- Features: [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-phase-9-implementation]]
