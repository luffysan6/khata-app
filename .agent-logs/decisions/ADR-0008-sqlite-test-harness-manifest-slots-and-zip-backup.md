---
type: decision
id: ADR-0008
date: 2026-11-28
status: accepted
tags:
  - adr
  - architecture
  - sqlite
  - backup
  - testing
related:
  - "[[Home]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]]"
affected_modules:
  - core
  - accounts
  - budgets
  - capture
  - categories
  - export
  - importer
  - notification
  - parser
  - recurring
  - settings
  - splits
  - tags
  - transactions
---

# ADR-0008: Real `node:sqlite` Test Harness, Manifest Decoupling, Sync Transaction Invariant & Portable ZIP Backups

> Back to [[Home]] · Recorded in [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]

## Status
`accepted`

## Context
- [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries|ADR-0003]] and [[features/phase-7-reliability-and-undo|Phase 7]] left three architectural gaps:
  1. `src/core/__tests__/mocks/expo-sqlite.ts` was an inert stub, preventing Vitest from executing real SQLite Drizzle migrations, FTS5 tables, foreign-key cascades, and aggregate SQL queries.
  2. Core domain Drizzle tables still lived in `src/core/db/base-tables.ts`, UI banners/app-lifecycle wiring leaked directly across `CaptureScreen`, `LedgerScreen`, `app/_layout.tsx`, and `app/(tabs)/_layout.tsx`, and most `*Screen.tsx` files exceeded 300–800 lines.
  3. JSON backups excluded receipt attachment binaries (`attachments/<ULID>.<ext>`), creating risk of losing receipt photos on phone replacement.
- While standing up real SQLite tests with `node:sqlite`, we also discovered a correctness hazard: `drizzle-orm/expo-sqlite` (`ExpoSQLiteSession.transaction`) executes `BEGIN`, invokes the callback synchronously, and commits immediately (`COMMIT`). Any `async (tx) => { await tx... }` callback commits on the first `await`, breaking atomicity.

## Options Considered
1. **Real `node:sqlite` + Zero-Dep ZIP vs. Third-Party Native/JS Dependencies**:
   - **Option A (`node:sqlite` adapter + pure-TS PKZIP)**: Zero new native dependencies or npm bloat; runs exact Drizzle SQL migrations (`load-drizzle-sql` plugin reading `.sql` files in `vitest.config.mjs`) via Node built-in `DatabaseSync`, and builds/parses standard `.zip` archives with CRC-32, STORE write, and STORE + RFC 1951 DEFLATE decompression (`src/modules/export/zip.ts`).
   - **Option B (`better-sqlite3` + `jszip`)**: Adds native C++ compilation pain on Windows/CI and extra bundle dependencies.
2. **Synchronous `db.transaction` Enforcement vs. Custom Async Wrapper**:
   - **Option A (Synchronous `.run()` callbacks)**: Keep Drizzle `db.transaction((tx) => { ... .run(); })` strictly synchronous in `registry.ts` and `repo.ts`/`service.ts` sites so Expo SQLite and `node:sqlite` execute atomically in one transaction block.
   - **Option B (Manual `BEGIN`/`COMMIT` helpers)**: Loses Drizzle `tx` API ergonomics and type safety.

## Decision
1. **Use Built-in `node:sqlite` (`DatabaseSync`) + Node FS Mocks in Vitest**: Upgrade `src/core/__tests__/mocks/expo-sqlite.ts` and companion Expo mocks (`expo-file-system.ts`, etc.) with `server.deps.inline: ['drizzle-orm']` and raw `.sql` loading in `vitest.config.mjs`, backed by real SQLite integration tests (`sqlite-integration.test.ts`).
2. **Enforce Synchronous `.run()` Inside `db.transaction`**: Eliminate `async`/`await` inside `db.transaction((tx) => ...)` callbacks across `core/registry.ts` and module `repo.ts`/`service.ts` files (`export`, `importer`, `splits`, `tags`).
3. **Complete Modular Ownership & `ModuleManifest` Decoupling**:
   - Keep only shared `baseColumns` in `src/core/db/base-tables.ts`; move all module tables into `src/modules/<name>/db.ts` and aggregate solely in `src/core/db/schema.ts`.
   - Extend `ModuleManifest` with `bannerContributors` (`capture.top`, `ledger.top`), `quickActions`, `onAppReady`, `onForegroundResume`, `onNotificationResponse`, and `seed` contributors so `app/_layout.tsx`, `app/(tabs)/_layout.tsx`, `capture`, `transactions`, and `core/db/seed.ts` require zero hardcoded cross-module imports.
   - Enforce DAG boundaries, `<= 300`-line `*Screen.tsx` limit, and static `no-slop-ui` rules automatically in `src/core/__tests__/architecture.test.ts`.
4. **Pure-TypeScript Portable ZIP Backup (`.zip` & `.json`)**: Bundle `backup.json` alongside `attachments/<ULID>.<ext>` bytes in a standard PKZIP archive, restoring receipt binaries during `commitBackupRestore` when restoring a `.zip` archive while keeping `.json` restore compatible.

## Consequences
- **Positive**: Real SQLite query/migration/FTS5/split/rollover/backup correctness is verified locally in seconds; zero circular dependencies or UI/architecture bloat can slip in silently; full ledger + receipts travel together in one offline ZIP file.
- **Rules Introduced**: Never use `async`/`await` inside Drizzle `db.transaction(...)` (always synchronous `.run()`); keep every `*Screen.tsx` file `<= 300` lines; extract shared platform checks (`@/core` `isWeb`/`isAndroid`) cleanly out of `service.ts` / `reminders.ts`.
- **Hardware Check**: On-device Expo Go / EAS Android check (Moto G54) remains a manual post-bundle check for hardware biometrics, notification reply actions, and external share-sheet intent behavior.

## Affected Modules & Files
- [[modules/core]] · [[modules/export]] · [[modules/capture]] · [[modules/transactions]] · [[modules/accounts]] · [[modules/budgets]] · [[modules/categories]] · [[modules/importer]] · [[modules/insights]] · [[modules/notification]] · [[modules/parser]] · [[modules/recurring]] · [[modules/settings]] · [[modules/splits]] · [[modules/tags]]
- Key infrastructure files: `vitest.config.mjs`, `src/core/registry.ts`, `src/core/platform.ts`, `src/core/db/schema.ts`, `src/core/ui/RegistryBannerSlot.tsx`, `src/core/__tests__/architecture.test.ts`, `src/core/__tests__/sqlite-integration.test.ts`, `src/modules/export/zip.ts`
