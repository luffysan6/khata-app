---
type: module
module: settings
status: active
tags:
  - module
  - settings
  - security
related:
  - "[[Home]]"
  - "[[decisions/ADR-0006-phase9-splits-importer-currency]]"
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `settings`

> Back to [[Home]]

## Purpose
Stores typed app preferences in SQLite `settings` table (`db.ts`), renders `MoreScreen` via `moduleRegistry.getSettingsSections()`, configures currency & number grouping (`CurrencyPickerSheet`), and enforces optional biometric/PIN `AppLockGate` over `(tabs)` while keeping `/capture` unlocked.

## Key Files
- `src/modules/settings/{db,index,manifest,schema,repo,service,app-lock}.ts`
- `src/modules/settings/hooks/useMoreController.ts`
- `src/modules/settings/ui/{AppLockGate,CurrencyPickerSheet,MoreScreen}.tsx` (247 lines) & `components/MoreCaptureSection.tsx`

## Known Scalability & Quality Notes
- Moved `settings` Drizzle table into `src/modules/settings/db.ts`.
- Decomposed `MoreScreen.tsx` cleanly via `useMoreController` & `MoreCaptureSection`, and removed the duplicate inline Capture settings sheet from `LedgerScreen.tsx` so Capture/Notification preferences live cleanly in one canonical screen.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0006-phase9-splits-importer-currency]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-27-phase-9-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]], [[sessions/2026-11-28-02-branding-khata-name-and-icon]]
