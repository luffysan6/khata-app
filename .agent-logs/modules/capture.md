---
type: module
module: capture
status: active
tags:
  - module
  - capture
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
---

# Module: `capture`

> Back to [[Home]]

## Purpose
Sub-3-second entry experience (`/capture` and app index route) with thumb-zone numeric keypad, type segmented control, most-used-first categories, type-aware account default, receipt photo attachment, and `BackHandler.exitApp()` after save (unless `stayOpenAfterSave` is enabled).

## Key Files
- `src/modules/capture/index.ts`
- `src/modules/capture/manifest.ts`
- `src/modules/capture/service.ts` (`defaultAccountsByType`, `setLastAccountForType`)
- `src/modules/capture/store.ts` (`useCaptureStore`)
- `src/modules/capture/ui/CaptureScreen.tsx`

## Known Scalability & Quality Notes
- Fixed in Phase 7: remembers last used account per transaction type, resolves portable attachment keys for thumbnails, and surfaces context load errors via `recordDiagnostic`.
- `CaptureScreen.tsx` still directly imports `NotificationPermissionBanner` from `@/modules/notification` (decouple via `ModuleRegistry` banner slot) and shares keypad/attachment patterns with `TransactionDetailScreen.tsx`.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]
- Features: [[features/phase-7-reliability-and-undo]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]]
