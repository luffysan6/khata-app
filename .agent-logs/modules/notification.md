---
type: module
module: notification
status: active
tags:
  - module
  - notification
  - android
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
---

# Module: `notification`

> Back to [[Home]]

## Purpose
Persistent silent quick-capture Android notification (`expo-notifications` + `expo-task-manager` + `plugins/withBootNotificationReceiver.js`) supporting inline `Expense`/`Income` reply actions, `Details` deep link, live today/month + configurable at-risk budget summary, lock-screen visibility preference, native 3s feedback restore, and boot re-posting.

## Key Files
- `src/modules/notification/index.ts`
- `src/modules/notification/manifest.ts`
- `src/modules/notification/background.ts`
- `src/modules/notification/service.ts` (`scheduleNativeFeedbackRestore`)
- `src/modules/notification/repo.ts` (SQL conditional-sum `getTodayAndMonthExpenseTotals`)
- `src/modules/notification/summary.ts`
- `src/modules/notification/constants.ts`
- `src/modules/notification/ui/NotificationPermissionBanner.tsx`
- `plugins/withBootNotificationReceiver.js`

## Known Scalability & Quality Notes
- Fixed in Phase 7: replaced background `setTimeout` feedback restore with native `TIME_INTERVAL` scheduling on `ONGOING_NOTIFICATION_ID`, and aggregated today/month totals in SQL.
- `NotificationPermissionBanner` is still directly imported by [[modules/capture|capture]]'s `CaptureScreen.tsx`; decouple via `ModuleRegistry` UI slot in future refactor.
- Android 14 dismissal behavior, `TIME_INTERVAL` exactness, & `LedgerBootReceiver` behavior should be verified on real Moto G54 hardware.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]]
- Features: [[features/phase-7-reliability-and-undo]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]]
