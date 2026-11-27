---
type: module
module: splits
status: active
tags:
  - module
  - splits
related:
  - "[[Home]]"
  - "[[decisions/ADR-0006-phase9-splits-importer-currency]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
---

# Module: `splits`

> Back to [[Home]]

## Purpose
Owns `transaction_splits` (`src/modules/splits/db.ts`, migration `0004_chunky_switch.sql`), enforces the `SUM(splits.amountMinor) === transaction.amountMinor` invariant (`validateSplitsForTotal`), provides batch split summaries for Ledger/Search rows, and registers `splitsBackupContributors` for JSON backup/restore.

## Key Files
- `src/modules/splits/db.ts` (`transactionSplits` Drizzle table with cascade FK + partial indexes)
- `src/modules/splits/schema.ts` (`validateSplitsForTotal`, `validateTransactionSplitBackupRows`)
- `src/modules/splits/repo.ts` (SQL queries and atomic split replacement)
- `src/modules/splits/service.ts`, `manifest.ts`, `index.ts`

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0006-phase9-splits-importer-currency]]
- Features: [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-phase-9-implementation]]
