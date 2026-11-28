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
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `budgets`

> Back to [[Home]]

## Purpose
Monthly category spending limits with 80% (`warning`) / 100% (`over`) thresholds, bounded 12-month rollover carry-over math, undoable delete (`restoreBudget`), and `notificationSummaryContributor` returning the most at-risk budget line.

## Key Files
- `src/modules/budgets/{db,index,manifest,progress,repo,schema,service}.ts`
- `src/modules/budgets/hooks/useBudgetsController.ts`
- `src/modules/budgets/ui/BudgetsScreen.tsx` (170 lines), `components/BudgetListRow.tsx`, `sheets/BudgetFormSheet.tsx`

## Known Scalability & Quality Notes
- Moved `budgets` Drizzle table cleanly into `src/modules/budgets/db.ts`.
- Decomposed `BudgetsScreen.tsx` (170 lines) using `useBudgetsController`, shared `<MonthHeaderTitle />` and `<FloatingAddButton />`, `BudgetListRow`, and `BudgetFormSheet`, surfacing load errors via `recordDiagnostic`.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]], [[decisions/ADR-0006-phase9-splits-importer-currency]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-27-phase-9-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]
