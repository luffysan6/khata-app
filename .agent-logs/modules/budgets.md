---
type: module
module: budgets
status: active
tags:
  - module
  - budgets
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]]"
  - "[[decisions/ADR-0006-phase9-splits-importer-currency]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
---

# Module: `budgets`

> Back to [[Home]]

## Purpose
Monthly category spending limits with 80% (`warning`) / 100% (`over`) thresholds, bounded 12-month rollover carry-over math, undoable delete (`restoreBudget`), and `notificationSummaryContributor` returning the most at-risk budget line.

## Key Files
- `src/modules/budgets/index.ts`
- `src/modules/budgets/manifest.ts`
- `src/modules/budgets/progress.ts` (`buildPriorRolloverRanges`, `computeBudgetCarryOverMinor`, `computeBudgetProgressItem`)
- `src/modules/budgets/repo.ts` (`getMonthlyExpenseSpendHistoryByCategory`)
- `src/modules/budgets/service.ts`
- `src/modules/budgets/schema.ts`
- `src/modules/budgets/ui/BudgetsScreen.tsx`

## Known Scalability & Quality Notes
- Implemented bounded 12-month carry-over rollover in Phase 7 via single SQL conditional-sum query; `BudgetsScreen.openEdit` edits `baseLimitMinor`.
- Updated `getExpenseSpendByCategoryForMonth()` and `getMonthlyExpenseSpendHistoryByCategory()` in Phase 9 to aggregate itemized `transaction_splits` alongside unsplit transactions via SQL without double-counting, subscribed to `transactions.bulkChanged`, and updated `BudgetsScreen` for configurable `CurrencyConfig`.
- `BudgetsScreen.tsx` (~640 lines) can still extract list rows and add/edit sheet into `ui/components/` and `ui/sheets/`.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]], [[decisions/ADR-0006-phase9-splits-importer-currency]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-27-phase-9-implementation]]
