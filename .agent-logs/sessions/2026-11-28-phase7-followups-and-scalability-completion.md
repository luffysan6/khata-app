---
type: session
date: 2026-11-28
status: completed
tags:
  - session
  - phase-7
  - architecture
  - testing
  - backup
related:
  - "[[Home]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
files_changed:
  - vitest.config.mjs
  - vitest.config.mts
  - src/core/platform.ts
  - src/core/attachments.ts
  - src/core/registry.ts
  - src/core/index.ts
  - src/core/db/base-tables.ts
  - src/core/db/client.ts
  - src/core/db/schema.ts
  - src/core/db/seed.ts
  - src/core/ui/ColorSwatchGrid.tsx
  - src/core/ui/ConfirmSheet.tsx
  - src/core/ui/FloatingAddButton.tsx
  - src/core/ui/MonthHeaderTitle.tsx
  - src/core/ui/RegistryBannerSlot.tsx
  - src/core/ui/useStagedAttachment.ts
  - src/core/__tests__/architecture.test.ts
  - src/core/__tests__/sqlite-integration.test.ts
  - src/core/__tests__/phase7.test.ts
  - src/core/__tests__/setup.ts
  - src/core/__tests__/mocks/expo-sqlite.ts
  - src/core/__tests__/mocks/expo-file-system.ts
  - src/core/__tests__/mocks/expo-image-picker.ts
  - src/core/__tests__/mocks/expo-document-picker.ts
  - src/core/__tests__/mocks/expo-sharing.ts
  - src/core/__tests__/mocks/expo-notifications.ts
  - index.ts
  - src/app/_layout.tsx
  - src/app/(tabs)/_layout.tsx
  - src/modules/index.ts
  - src/modules/export/zip.ts
---

# Session: Phase 7 Follow-ups & Scalability Guide Completion

> Back to [[Home]] · Continues [[sessions/2026-11-27-phase-7-implementation]]

## Context & Goal
- Pick up and complete every deferred follow-up left in [[features/phase-7-reliability-and-undo|Phase 7]], [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries|ADR-0003]], module notes, and `docs/architecture-scalability-guide.md`:
  1. Real SQLite Vitest harness (`node:sqlite` + real SQL migrations + FS/Expo mocks) and automated architecture boundary guardrails.
  2. Synchronous `db.transaction((tx) => ... .run())` correctness fix uncovered by real SQLite tests.
  3. Full Drizzle schema decentralization into `src/modules/<name>/db.ts` and `ModuleManifest` slot/lifecycle decoupling (`_layout.tsx`, `(tabs)/_layout.tsx`, `CaptureScreen`, `LedgerScreen`, `seed.ts`).
  4. Portable ZIP backup & restore (`backup.json` + `attachments/` receipt binaries).
  5. Shared `core/ui` primitives and screen decomposition (`<= 300` lines across all 16 module `*Screen.tsx` files), eliminating silent `.catch(() => undefined)` handlers and removing banned entrance/layout animations.

## Summary of Updates
- **Real SQLite Vitest Harness & Architecture Guardrails**:
  - Replaced `vitest.config.mts` with `vitest.config.mjs` (raw Drizzle `.sql` loader + `server.deps.inline: ['drizzle-orm']`), implemented a full `node:sqlite` (`DatabaseSync`) adapter in `src/core/__tests__/mocks/expo-sqlite.ts`, added real temp-directory `expo-file-system` and Expo picker/sharing/notification mocks, and added `resetDatabaseClientForTests()` in `src/core/db/client.ts`.
  - Fixed synchronous `db.transaction((tx) => ...)` atomicity bug across `core/registry.ts`, `export/repo.ts`, `importer/repo.ts`, `splits/{repo,service}.ts`, and `tags/{repo,service}.ts`.
  - Extracted `@/core` platform helper (`src/core/platform.ts`) so `notification/service.ts` and `recurring/reminders.ts` never import `react-native`.
  - Made `registerModules()` idempotent per-manifest id and added `architecture.test.ts` + `sqlite-integration.test.ts` enforcing DAG boundaries, route isolation, `*Screen.tsx` `<= 300` lines, and `no-slop-ui` static bans.
- **Schema Decentralization & Manifest Decoupling**:
  - Moved table definitions out of `src/core/db/base-tables.ts` (retaining only `baseColumns`) into `accounts/db.ts`, `budgets/db.ts`, `categories/db.ts`, `parser/db.ts`, `recurring/db.ts`, `settings/db.ts`, `transactions/db.ts`, alongside `tags/db.ts` and `splits/db.ts`, aggregated by `src/core/db/schema.ts` with zero schema drift (`drizzle-kit check`).
  - Added `bannerContributors`, `quickActions`, `onAppReady`, `onForegroundResume`, `onNotificationResponse`, and `seed` hooks to `ModuleManifest`; decoupled `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`, `src/core/db/seed.ts`, `CaptureScreen.tsx`, and `LedgerScreen.tsx` (removing the inline duplicate settings sheet from `LedgerScreen.tsx` and moving the backup reminder to `export/ui/BackupReminderBanner.tsx` in the `ledger.top` slot).
- **Portable ZIP Archive Export & Restore**:
  - Implemented pure-TypeScript PKZIP builder/reader (`src/modules/export/zip.ts` with CRC-32, STORE write, STORE + RFC 1951 DEFLATE read), byte helpers in `src/core/attachments.ts`, dry-run preview count (`BackupDryRunSheet.tsx`), and end-to-end receipt binary restoration.
- **Screen Decomposition & UI Compliance**:
  - Extracted shared `src/core/ui/` primitives (`MonthHeaderTitle`, `FloatingAddButton`, `ColorSwatchGrid`, `ConfirmSheet`, `useStagedAttachment`).
  - Decomposed all remaining oversized screens into `hooks/`, `ui/components/`, and `ui/sheets/` (`CaptureScreen`, `TransactionDetailScreen`, `LedgerScreen`, `SearchScreen`, `RecentlyDeletedScreen`, `RecurringScreen`, `BudgetsScreen`, `AccountsScreen`, `MoreScreen`, `ImporterScreen`, `RulesScreen`, `InsightsScreen`, `TagsScreen`, `CategoriesScreen`, `ExportImportScreen`), bringing every `*Screen.tsx` between `109` and `296` lines.
  - Replaced silent `.catch(() => undefined)` error swallowing in controllers/screens with `recordDiagnostic(...)` and inline error state; removed `FadeIn` / `LinearTransition` animations from `TransactionDetailScreen`.

## Decisions Made
- [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup|ADR-0008: Real node:sqlite Test Harness, Manifest Decoupling, Sync Transaction Invariant & Portable ZIP Backups]]

## Modules & Features Touched
- Features: [[features/phase-7-reliability-and-undo]]
- Modules: [[modules/core]], [[modules/capture]], [[modules/transactions]], [[modules/export]], [[modules/budgets]], [[modules/accounts]], [[modules/recurring]], [[modules/settings]], [[modules/notification]], [[modules/categories]], [[modules/parser]], [[modules/importer]], [[modules/insights]], [[modules/tags]], [[modules/splits]]

## File-by-File Changes

| File | Action | Summary of Change & Reason |
| :--- | :--- | :--- |
| `vitest.config.mjs`, `vitest.config.mts` | created / deleted | Load raw Drizzle `.sql` migrations and inline `drizzle-orm` so real SQLite tests run under Vitest |
| `src/core/__tests__/mocks/*`, `src/core/__tests__/setup.ts` | modified / created | Replaced SQLite stub with `node:sqlite` (`DatabaseSync`) adapter; added FS/picker/sharing/notification mocks |
| `src/core/__tests__/sqlite-integration.test.ts`, `architecture.test.ts`, `phase7.test.ts` | created / modified | Real SQLite migration, FTS5, rollover, split, ZIP+receipt restore tests + DAG/line-count/`no-slop-ui` assertions |
| `src/core/platform.ts`, `src/core/attachments.ts`, `src/core/db/client.ts` | created / modified | Pure JS platform helper, attachment binary byte helpers, test client reset |
| `src/core/db/base-tables.ts`, `schema.ts`, `seed.ts`, `src/modules/*/db.ts`, `schema.ts` | modified / created | Decentralized all 10 Drizzle tables into module `db.ts` files; seed via `moduleRegistry.runSeedContributors()` |
| `src/core/registry.ts`, `src/core/ui/RegistryBannerSlot.tsx`, `src/modules/*/manifest.ts`, `src/modules/index.ts`, `index.ts` | modified / created | Added banner slots (`capture.top`, `ledger.top`), `quickActions`, lifecycle & seed hooks, idempotent registration |
| `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx` | modified | Driven tabs, quick actions, notification routing, and lifecycle purely via `moduleRegistry` |
| `src/modules/export/{zip.ts,schema.ts,serializer.ts,service.ts,index.ts}`, `BackupReminderBanner.tsx`, `BackupDryRunSheet.tsx`, `hooks/useExportImportController.ts` | created / modified | Pure-TS ZIP archive export/import + CRC-32/DEFLATE, receipt restoration, `ledger.top` reminder banner |
| `src/core/ui/{MonthHeaderTitle,FloatingAddButton,ColorSwatchGrid,ConfirmSheet,useStagedAttachment}.ts*`, `src/core/index.ts` | created / modified | Shared editorial UI primitives & attachment staging hook reused across screens |
| `src/core/registry.ts`, `export/repo.ts`, `importer/repo.ts`, `splits/{repo,service}.ts`, `tags/{repo,service}.ts` | modified | Fixed `db.transaction` callbacks to use synchronous `.run()` cleanly |
| `src/modules/{capture,transactions,budgets,accounts,recurring,settings,importer,parser,insights,tags,categories}/{hooks,ui}/**/*` | created / modified | Decomposed all screens `<= 300` lines; surfaced errors via `recordDiagnostic`; removed `FadeIn`/`LinearTransition` |
| `src/modules/notification/service.ts`, `src/modules/recurring/reminders.ts` | modified | Switched OS checks from `react-native` to `@/core` `isWeb`/`isAndroid` |

## Verification
- `npm.cmd run typecheck` (`tsc --noEmit`): passed cleanly with `0` errors (exit 0).
- `npx.cmd drizzle-kit check`: passed (`Everything's fine`, zero schema drift).
- `npm.cmd test` (`vitest run`): **11 / 11 test files passed, 62 / 62 tests passed** (10.18s), including `sqlite-integration.test.ts` (4 tests), `architecture.test.ts` (6 tests), and `phase7.test.ts` (6 tests).
- `npx.cmd expo export --platform android --no-bytecode --output-dir <scratch>/verify-export --clear`: bundled cleanly (`Android Bundled 72167ms index.ts (2588 modules)`, 4.4MB JS bundle + 27 assets, exit 0).
- Screen size verification (`architecture.test.ts` + PowerShell line count): all 16 `*Screen.tsx` files range from `109` (`RecurringScreen.tsx`) to `296` (`SearchScreen.tsx`) lines (`<= 300`).
- `no-slop-ui` Step 4 audit & token check across `src/core/ui/` & `src/modules/**/ui/`: `0` `fontWeight:` overrides, `0` `FadeIn`/`LinearGradient`/`elevation > 0`, `0` ad-hoc screen hex colors.

## Follow-ups & Open Risks
- Physical Moto G54 hardware smoke check (Android dev build: inline notification replies, share sheet ZIP export/restore, camera receipts, biometric AppLock) remains an external manual device verification item.
