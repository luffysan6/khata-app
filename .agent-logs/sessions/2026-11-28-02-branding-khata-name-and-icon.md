---
type: session
date: 2026-11-28
status: completed
tags:
  - session
  - branding
  - icons
  - android
related:
  - "[[Home]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
  - "[[decisions/ADR-0007-minimal-design-system]]"
files_changed:
  - app.json
  - package.json
  - package-lock.json
  - AGENTS.md
  - plugins/withBootNotificationReceiver.js
  - assets/images/icon.png
  - assets/images/android-icon-foreground.png
  - assets/images/android-icon-background.png
  - assets/images/android-icon-monochrome.png
  - assets/images/splash-icon.png
  - assets/images/splash-icon-dark.png
  - assets/images/favicon.png
  - assets/images/notification-icon.png
  - assets/images/notification-large-icon.png
  - src/core/db/client.ts
  - src/core/diagnostics.ts
  - src/modules/notification/constants.ts
  - src/modules/recurring/reminders.ts
  - src/modules/export/service.ts
  - src/modules/settings/ui/AppLockGate.tsx
  - src/modules/settings/ui/components/MoreCaptureSection.tsx
  - src/modules/recurring/ui/RecurringScreen.tsx
---

# Session: Rename App to Khata & Generate Braun-Inspired Minimalist Icon Suite

> Back to [[Home]] · Follows [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]

## Context & Goal
- Retire the temporary `working-title-ledger` placeholder name per user direction:
  1. Brand the app as **`Khata`** (`khata`, Android package `com.personal.khata`, URL scheme `khata://`, database `khata.db`).
  2. Replace all default Expo template icons (`icon.png`, Android adaptive foreground/background/monochrome, light/dark splash icons, and favicon) with a custom **Braun-inspired minimalist keypad & ledger readout mark** rendered cleanly in the [[decisions/ADR-0007-minimal-design-system|warm-stone / obsidian / emerald palette]].

## Summary of Updates
- **Full Identity & Identifier Rename**:
  - Updated `package.json` & `package-lock.json` (`"name": "khata"`), `app.json` (`name: "Khata"`, `slug: "khata"`, `scheme: "khata"`, `android.package: "com.personal.khata"`, `adaptiveIcon.backgroundColor: "#0C0C09"`, and dark splash support), and `AGENTS.md`.
  - Updated native boot receiver (`plugins/withBootNotificationReceiver.js` -> `KhataBootReceiver`, `com.personal.khata`, `khata.boot_repost`), SQLite database filename (`khata.db`), diagnostic tag (`[khata:*]`), notification/reminder channel IDs (`khata_ongoing_capture`, `khata_quick_capture`, `khata-ongoing-summary`, `KHATA_BACKGROUND_NOTIFICATION_TASK`, `khata_recurring_reminders`, `khata-reminder:`), export filenames (`khata-backup-*`, `khata-archive-*`, `khata-transactions-*`), and user-facing lock/settings/recurring strings (`Khata`) while keeping the in-app financial ledger tab terminology (`Ledger` / `/ledger`) clear.
- **Custom Vector-Rendered Icon & Splash Suite**:
  - Generated 4x supersampled anti-aliased PNGs in `assets/images/`:
    - `icon.png` (`1024x1024`): Matte `#0C0C09` obsidian housing with `2×1` warm-stone readout bar + horizontal rule, muted slate auxiliary key, `2×2` alabaster `#F4F4F1` numeric keycaps, and tall matte emerald `#1C914C` Save key.
    - `android-icon-background.png` (`512x512`) & `android-icon-foreground.png` (`512x512` transparent within strict Android 66/108 adaptive safe circle).
    - `android-icon-monochrome.png` (`432x432` pure alpha mask silhouette for Android Material You themed icons).
    - `splash-icon.png` (`512x512` obsidian/stone/deep-emerald on `#F4F4F1`) & `splash-icon-dark.png` (`512x512` alabaster/stone/emerald on `#0C0C09`).
    - `favicon.png` (`48x48` rounded obsidian emblem).
    - `notification-icon.png` (`96x96` all-white `#FFFFFF` transparent silhouette for Android status bar / notification header tint) and `notification-large-icon.png` (`256x256` rounded obsidian Khata badge for Android notification cards), wired into `app.json` under the `expo-notifications` plugin (`color: "#1C914C"`).

## File-by-File Changes

| File | Action | Summary of Change & Reason |
| :--- | :--- | :--- |
| `app.json`, `package.json`, `package-lock.json`, `AGENTS.md` | modified | Rename app to `Khata` / `khata`, `com.personal.khata`, obsidian adaptive background `#0C0C09`, and light/dark splash icons |
| `assets/images/{icon,android-icon-*,splash-icon*,favicon}.png` | modified / created | Custom supersampled Braun-inspired keypad/tally icon suite across all Android, splash, and web targets |
| `plugins/withBootNotificationReceiver.js`, `src/modules/notification/constants.ts`, `src/modules/recurring/reminders.ts` | modified | Rename boot receiver (`KhataBootReceiver`), package `com.personal.khata`, and notification/reminder IDs to `khata*` |
| `src/core/db/client.ts`, `src/core/diagnostics.ts` | modified | Rename local SQLite database file to `khata.db` and console diagnostic prefix to `[khata:*]` |
| `src/modules/export/service.ts`, `src/modules/settings/ui/{AppLockGate,components/MoreCaptureSection}.tsx`, `src/modules/recurring/ui/RecurringScreen.tsx` | modified | Update backup share filenames (`khata-backup-*`, `khata-archive-*`, `khata-transactions-*`) and UI copy to `Khata` |

## Verification
- `npm.cmd run typecheck` (`tsc --noEmit`): passed (`0` errors).
- `npm.cmd test`: **11 / 11 test files passed, 62 / 62 tests passed** (`8.74s`).
- `npx.cmd expo export --platform android --no-bytecode --output-dir <scratch>/verify-khata --clear`: bundled cleanly (`2588 modules`, `4.4MB` JS bundle + `27` assets).
- Visually inspected rendered PNG assets under `assets/images/` via `read_file` (`icon.png`, `splash-icon.png`, `splash-icon-dark.png`, `android-icon-foreground.png`, `android-icon-monochrome.png`, `favicon.png`).

## Follow-ups & Open Risks
- Package/DB rename starts a clean app identity (`com.personal.khata`, `khata.db`) on Android; rebuild native dev client (`npx expo run:android` / EAS dev build) to inspect the adaptive & themed Material You icon and boot receiver on the Moto G54.
