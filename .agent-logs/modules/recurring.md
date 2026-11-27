---
type: module
module: recurring
status: active
tags:
  - module
  - recurring
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
---

# Module: `recurring`

> Back to [[Home]]

## Purpose
Manages weekly/monthly/yearly recurring templates (`auto_post` or `remind_only`), serialized catch-up materialization (`maxOccurrences = 12`), undoable rule deletion (`restoreRecurringRule`), due reminder actions (`record` / `skip`), and scheduled local reminder notifications.

## Key Files
- `src/modules/recurring/index.ts`
- `src/modules/recurring/manifest.ts`
- `src/modules/recurring/service.ts`
- `src/modules/recurring/repo.ts`
- `src/modules/recurring/schedule.ts`
- `src/modules/recurring/reminders.ts`
- `src/modules/recurring/schema.ts`
- `src/modules/recurring/ui/RecurringScreen.tsx`

## Known Scalability & Quality Notes
- Fixed in Phase 7: `transactions_active_recurring_idx` partial index now accelerates `hasRecurringOccurrence()`, foreground resume calls in `src/app/_layout.tsx` are throttled (`15s` cooldown), and deleting a rule shows `UndoBanner`.
- `RecurringScreen.tsx` (~830 lines) should still be decomposed into list rows and rule editor sheets.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]]
