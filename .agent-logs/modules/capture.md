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
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `capture`

> Back to [[Home]]

## Purpose
Sub-3-second entry experience (`/capture` and app index route) with thumb-zone numeric keypad, type segmented control, most-used-first categories, type-aware account default, receipt photo attachment, and `BackHandler.exitApp()` after save (unless `stayOpenAfterSave` is enabled).

## Key Files
- `src/modules/capture/index.ts`, `manifest.ts` (registers `capture` tab & `quickActions`), `service.ts`, `store.ts`
- `src/modules/capture/hooks/useCaptureController.ts`
- `src/modules/capture/ui/CaptureScreen.tsx` (215 lines)
- `src/modules/capture/ui/components/CaptureTopBar.tsx` & `CaptureAccountNoteBar.tsx`

## Known Scalability & Quality Notes
- Decoupled notification banner wiring cleanly via `<RegistryBannerSlot slot="capture.top" />` (`ModuleManifest.bannerContributors`), eliminating the cross-module UI import from `@/modules/notification`.
- Extracted `useCaptureController` (reusing shared `useStagedAttachment` hook), `CaptureTopBar`, and `CaptureAccountNoteBar`, reducing `CaptureScreen.tsx` to 215 lines.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-7-reliability-and-undo]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]
