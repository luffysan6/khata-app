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
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `transactions`

> Back to [[Home]]

## Purpose
Core financial ledger: transaction creation, editing, soft-delete with Undo + 30-day Recently Deleted restore/purge (`/trash`), duplication, FTS5 search & multi-facet filtering (`/search`), one-tap needs-review triage (`/triage`), SQL monthly totals & day-grouped ledger presentation, tag filtering/editing, and itemized category splits via [[modules/splits|splits]].

## Key Files
- `src/modules/transactions/db.ts` (`transactions` Drizzle table), `index.ts`, `manifest.ts`, `repo.ts`, `service.ts`, `ledger-rows.ts`, `search-dates.ts`, `schema.ts`
- `src/modules/transactions/hooks/{useLedgerController,useSearchController,useTransactionDetailController}.ts`
- `src/modules/transactions/ui/components/{TransactionListRow,LedgerDayHeader,LedgerSummaryStrip,LedgerFilterBar,LedgerNeedsReviewStrip,DetailFieldsTable,DetailActionsSection,DeletedTransactionRow}.tsx`
- `src/modules/transactions/ui/sheets/{SearchFacetsSheet,TransactionDetailSheets}.tsx`
- `src/modules/transactions/ui/{LedgerScreen,SearchScreen,NeedsReviewTriageScreen,TransactionDetailScreen,RecentlyDeletedScreen}.tsx`

## Known Scalability & Quality Notes
- Moved `transactions` Drizzle table definition cleanly into `src/modules/transactions/db.ts`.
- Decomposed all five screens into controller hooks, reusable row/header components, and sheets (every screen `<= 296` lines).
- Replaced direct `LedgerScreen` backup reminder and duplicate Capture settings sheet with `<RegistryBannerSlot slot="ledger.top" />` and `<ConfirmSheet />`; removed banned `FadeIn`/`LinearTransition` animations from `TransactionDetailScreen`.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]], [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]], [[decisions/ADR-0006-phase9-splits-importer-currency]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-27-phase-9-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]
