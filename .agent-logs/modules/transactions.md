---
type: module
module: transactions
status: active
tags:
  - module
  - transactions
  - ledger
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]]"
  - "[[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]"
  - "[[decisions/ADR-0006-phase9-splits-importer-currency]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
---

# Module: `transactions`

> Back to [[Home]]

## Purpose
Core financial ledger: transaction creation, editing, soft-delete with Undo + 30-day Recently Deleted restore/purge (`/trash`), duplication, FTS5 search & multi-facet filtering (`/search`), one-tap needs-review triage (`/triage`), SQL monthly totals & day-grouped ledger presentation, tag filtering/editing, and itemized category splits via [[modules/splits|splits]].

## Key Files
- `src/modules/transactions/index.ts`, `manifest.ts`, `repo.ts`, `service.ts`, `ledger-rows.ts`, `search-dates.ts`, `schema.ts`
- `src/modules/transactions/ui/components/TransactionListRow.tsx`
- `src/modules/transactions/ui/LedgerScreen.tsx`
- `src/modules/transactions/ui/SearchScreen.tsx` & `src/app/search.tsx`
- `src/modules/transactions/ui/NeedsReviewTriageScreen.tsx` & `src/app/triage.tsx`
- `src/modules/transactions/ui/TransactionDetailScreen.tsx`
- `src/modules/transactions/ui/RecentlyDeletedScreen.tsx` & `src/app/trash.tsx`

## Known Scalability & Quality Notes
- Extracted `TransactionListRow` in Phase 8 and added split summary display, split category filtering in `repo.ts`, and `SplitEditorSheet` integration in Phase 9; `LedgerScreen.tsx` and `TransactionDetailScreen.tsx` can still decompose their remaining inline sheets/headers further.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]], [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]], [[decisions/ADR-0006-phase9-splits-importer-currency]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-27-phase-9-implementation]]
