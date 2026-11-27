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
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
---

# Module: `settings`

> Back to [[Home]]

## Purpose
Stores typed app preferences in SQLite `settings` table (`stayOpenAfterSave`, `themePreference`, `appLockEnabled`, `lastExportedAt`, `backupReminderSnoozedAt`, `disabledIntentWords`, `notificationPromptDismissed`, `notificationLockscreenVisible`, `notificationShowBudget`, `lastAccountByType`, `app.currency`), renders `MoreScreen` via `moduleRegistry.getSettingsSections()`, configures currency & number grouping (`CurrencyPickerSheet`), and enforces optional biometric/PIN `AppLockGate` over `(tabs)` while keeping `/capture` unlocked.

## Key Files
- `src/modules/settings/index.ts`
- `src/modules/settings/manifest.ts`
- `src/modules/settings/schema.ts`
- `src/modules/settings/repo.ts`
- `src/modules/settings/service.ts`
- `src/modules/settings/app-lock.ts`
- `src/modules/settings/ui/AppLockGate.tsx`
- `src/modules/settings/ui/CurrencyPickerSheet.tsx`
- `src/modules/settings/ui/MoreScreen.tsx`

## Known Scalability & Quality Notes
- Added notification privacy & budget toggles plus `LAST_ACCOUNT_BY_TYPE` in Phase 7, and configurable `CurrencyConfig` (`app.currency`) + `CurrencyPickerSheet` in Phase 9; `MoreScreen` surfaces diagnostic errors instead of silent catches.
- "Stay open after save" and "Re-post quick notification" controls in `MoreScreen.tsx` remain duplicated in `LedgerScreen.tsx`'s Capture Options bottom sheet.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0006-phase9-splits-importer-currency]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-27-phase-9-implementation]]
