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
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
  - "[[sessions/2026-11-28-02-branding-khata-name-and-icon]]"
---

# Module: `notification`

> Back to [[Home]]

## Purpose
Persistent silent quick-capture Android notification (`expo-notifications` + `expo-task-manager` + `plugins/withBootNotificationReceiver.js` -> `KhataBootReceiver`) supporting inline `Expense`/`Income` reply actions, `Details` deep link, live today/month + configurable at-risk budget summary, lock-screen visibility preference, native 3s feedback restore, and boot re-posting (`khata_ongoing_capture` / `khata.boot_repost`).

## Key Files
- `src/modules/notification/index.ts`, `manifest.ts` (contributes `NotificationPermissionBanner` to `capture.top`, `onAppReady`, `onForegroundResume`, `onNotificationResponse`, `onEvent`)
- `src/modules/notification/background.ts`
- `src/modules/notification/service.ts` (`scheduleNativeFeedbackRestore`, uses `@/core` `isAndroid`/`isWeb`)
- `src/modules/notification/{repo,summary,constants}.ts`
- `src/modules/notification/ui/NotificationPermissionBanner.tsx`
- `plugins/withBootNotificationReceiver.js`
- `app.json` (`expo-notifications` plugin: `./assets/images/notification-icon.png`, `./assets/images/notification-large-icon.png`, tint `#1C914C`)

## Known Scalability & Quality Notes
- Fixed in Phase 7 & follow-up: replaced background `setTimeout` feedback restore with native `TIME_INTERVAL` scheduling, switched platform checks to `@/core`, and decoupled banner & app lifecycle wiring via `notificationModuleManifest` (`ADR-0008`).
- Android 14 dismissal behavior, `TIME_INTERVAL` exactness, & `KhataBootReceiver` behavior should be verified on real Moto G54 hardware.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-7-reliability-and-undo]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]], [[sessions/2026-11-28-02-branding-khata-name-and-icon]]
