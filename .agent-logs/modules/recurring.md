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
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `recurring`

> Back to [[Home]]

## Purpose
Manages weekly/monthly/yearly recurring templates (`auto_post` or `remind_only`), serialized catch-up materialization (`maxOccurrences = 12`), undoable rule deletion (`restoreRecurringRule`), due reminder actions (`record` / `skip`), and scheduled local reminder notifications.

## Key Files
- `src/modules/recurring/{db,index,manifest,service,repo,schedule,reminders,schema}.ts`
- `src/modules/recurring/hooks/useRecurringController.ts`
- `src/modules/recurring/ui/RecurringScreen.tsx` (109 lines), `components/{RecurringRuleRow,DueRemindersSection}.tsx`, `sheets/RecurringRuleFormSheet.tsx`

## Known Scalability & Quality Notes
- Moved `recurringRules` Drizzle table into `src/modules/recurring/db.ts`; switched `reminders.ts` platform check to `@/core` `isWeb`.
- Wired foreground materialization through `recurringModuleManifest.onForegroundResume` and decomposed `RecurringScreen.tsx` (109 lines) via `useRecurringController`, `RecurringRuleRow`, `DueRemindersSection`, and `RecurringRuleFormSheet`, replacing `.catch(() => undefined)` with `recordDiagnostic`.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]], [[sessions/2026-11-28-02-branding-khata-name-and-icon]]
