---
type: feature
phase: phase-7
status: completed
tags:
  - feature
  - phase-7
  - reliability
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]]"
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Feature Track: Phase 7 — Reliability, Undo & Capture Polish

> Back to [[Home]] · Full spec: [feature-roadmap.md](../../docs/feature-roadmap.md)

## Goal & Principles Check
Close v0.1.0 reliability/correctness loose ends and stabilize SQL/modularity foundations while keeping `/capture` and inline notification capture under 3 seconds.

## Planned Deliverables
- [x] **SQL Scalability Step 1**: SQL-side aggregations in [[modules/accounts|accounts]] (`getAccountNetDeltasByAccountId`), [[modules/transactions|transactions]] (`getMonthTotals`, `LEFT JOIN` `listTransactionsForMonth`), and [[modules/notification|notification]] (`getTodayAndMonthExpenseTotals`), plus 6 partial composite indexes (`0002_whole_hardball.sql`).
- [x] **7.1 Undo Toast & Recently Deleted (Trash)**: `UndoBanner` + `useUndoStore` across transactions/budgets/recurring, plus `RecentlyDeletedScreen` (`/trash`) with 30-day restore & permanent purge.
- [x] **7.2 True Budget Rollover Math**: Bounded 12-month net carry-over in [[modules/budgets|budgets]] per [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore|ADR-0004]].
- [x] **7.3 Portable Attachments & FK-Safe Backups**: Relative `attachments/<ULID>.<ext>` keys, pre-restore cross-table FK validation, and orphaned attachment cleanup in [[modules/export|export]].
- [x] **7.4 Notification Reliability & Preferences**: Native 3s `TIME_INTERVAL` feedback restore in [[modules/notification|notification]] + lock-screen & budget-line toggles in [[modules/settings|settings]].
- [x] **7.5 Capture Micro-Ergonomics & Error Surfacing**: Type-aware last-used account (`LAST_ACCOUNT_BY_TYPE`), throttled foreground resume refresh, and `recordDiagnostic` local error surfacing.
- [x] **Real SQLite Test Harness & Screen Decomposition (Follow-up)**: Replaced `mocks/expo-sqlite.ts` stub with `node:sqlite` (`DatabaseSync`) + FS/Expo mocks (`sqlite-integration.test.ts` + `architecture.test.ts`) and decomposed every module `*Screen.tsx` to `<= 300` lines (`109–296`).
- [x] **Portable ZIP Backup Bundle (Follow-up)**: Built zero-dependency PKZIP archive export/import (`src/modules/export/zip.ts` + receipt restoration in `commitBackupRestore` + `BackupDryRunSheet` receipt preview).

## Affected Modules
- [[modules/core]] · [[modules/accounts]] · [[modules/transactions]] · [[modules/budgets]] · [[modules/export]] · [[modules/notification]] · [[modules/capture]] · [[modules/recurring]] · [[modules/settings]] · [[modules/categories]] · [[modules/parser]] · [[modules/importer]] · [[modules/insights]] · [[modules/tags]] · [[modules/splits]]

## Linked Decisions & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]
