---
type: session
date: 2026-11-27
status: completed
tags:
  - session
  - phase-7
  - sql
  - undo
  - rollover
  - backups
  - notifications
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]]"
  - "[[features/phase-7-reliability-and-undo]]"
files_changed:
  - src/core/db/schema.ts
  - drizzle/0002_whole_hardball.sql
  - drizzle/migrations.js
  - drizzle/meta/_journal.json
  - drizzle/meta/0002_snapshot.json
  - src/core/attachment-keys.ts
  - src/core/attachments.ts
  - src/core/diagnostics.ts
  - src/core/undo-store.ts
  - src/core/ui/ScreenHeader.tsx
  - src/core/ui/UndoBanner.tsx
  - src/core/ui/ImageViewerModal.tsx
  - src/core/index.ts
  - src/modules/accounts/repo.ts
  - src/modules/accounts/service.ts
  - src/modules/transactions/schema.ts
  - src/modules/transactions/repo.ts
  - src/modules/transactions/service.ts
  - src/modules/transactions/manifest.ts
  - src/modules/transactions/index.ts
  - src/modules/transactions/ui/RecentlyDeletedScreen.tsx
  - src/modules/transactions/ui/LedgerScreen.tsx
  - src/modules/transactions/ui/TransactionDetailScreen.tsx
  - src/app/trash.tsx
  - src/modules/budgets/progress.ts
  - src/modules/budgets/repo.ts
  - src/modules/budgets/service.ts
  - src/modules/budgets/index.ts
  - src/modules/budgets/ui/BudgetsScreen.tsx
  - src/modules/recurring/repo.ts
  - src/modules/recurring/service.ts
  - src/modules/recurring/index.ts
  - src/modules/recurring/ui/RecurringScreen.tsx
  - src/modules/export/repo.ts
  - src/modules/export/serializer.ts
  - src/modules/export/service.ts
  - src/modules/export/index.ts
  - src/modules/export/ui/ExportImportScreen.tsx
  - src/modules/notification/repo.ts
  - src/modules/notification/service.ts
  - src/modules/notification/manifest.ts
  - src/modules/settings/schema.ts
  - src/modules/settings/service.ts
  - src/modules/settings/index.ts
  - src/modules/settings/ui/MoreScreen.tsx
  - src/modules/capture/service.ts
  - src/modules/capture/ui/CaptureScreen.tsx
  - src/app/_layout.tsx
  - src/core/__tests__/phase7.test.ts
---

# Session: Phase 7 Implementation (SQL Scaling, Undo/Trash, Rollover, Backups & Hardening)

> Back to [[Home]] · Previous: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]

## Context & Goal
Implement [[features/phase-7-reliability-and-undo|Phase 7]] alongside SQL scalability foundations from [architecture-scalability-guide.md](../../docs/architecture-scalability-guide.md) while keeping unit tests minimal and focused.

## Summary of Updates
- **SQL Aggregations & Partial Indexes**: Replaced full-table JS scans in [[modules/accounts|accounts]], [[modules/transactions|transactions]], and [[modules/notification|notification]] with SQL `SUM`/`CASE`/`GROUP BY`/`LEFT JOIN` queries, and generated Drizzle migration `0002_whole_hardball.sql` adding 6 partial indexes (`WHERE deleted_at IS NULL`) on `transactions`.
- **Undo Toast & Recently Deleted (7.1)**: Added `useUndoStore`, `UndoBanner`, `ScreenHeader`, `restoreTransaction` / `restoreBudget` / `restoreRecurringRule`, permanent purge + 30-day expiry cleanup, and `RecentlyDeletedScreen` at `/trash`.
- **Budget Rollover Math (7.2)**: Implemented 12-month bounded cumulative carry-over (`buildPriorRolloverRanges`, `computeBudgetCarryOverMinor`, `getMonthlyExpenseSpendHistoryByCategory`) and updated `BudgetsScreen` display + base-limit editing.
- **Portable Attachments & FK-Safe Backups (7.3)**: Switched managed attachments to portable `attachments/<ULID>.<ext>` keys (`attachment-keys.ts` + `attachments.ts`), added cross-table reference validation in `validateAndSummarizeBackup()`, and added orphaned attachment cleanup in [[modules/export|export]].
- **Notification & Capture Hardening (7.4 & 7.5)**: Replaced background `setTimeout` feedback restore with native 3s `TIME_INTERVAL` scheduling, added lock-screen & budget-line notification settings in `MoreScreen`, added per-type default account tracking (`LAST_ACCOUNT_BY_TYPE`), throttled foreground resume refreshes in `_layout.tsx`, and added `recordDiagnostic` local error recording.
- **Minimal Verification Suite**: Added 4 targeted unit tests in `src/core/__tests__/phase7.test.ts`.

## Decisions Made
- [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore|ADR-0004: Phase 7 Budget Rollover Policy, Portable Attachment Keys & Native Feedback Restore]]

## Modules & Features Updated
- Modules: [[modules/core]], [[modules/accounts]], [[modules/transactions]], [[modules/budgets]], [[modules/recurring]], [[modules/export]], [[modules/notification]], [[modules/settings]], [[modules/capture]]
- Features: [[features/phase-7-reliability-and-undo]]

## File-by-File Changes

| File | Action | Summary of Change & Reason |
| :--- | :--- | :--- |
| `src/core/db/schema.ts`, `drizzle/0002_whole_hardball.sql`, `drizzle/migrations.js`, `drizzle/meta/*` | modified / created | Added 6 partial composite indexes (`WHERE deleted_at IS NULL`) on `transactions` including `recurring_id` and generated Drizzle migration `0002`. |
| `src/core/diagnostics.ts` | created | Added 50-entry local-only diagnostic error ring buffer (`recordDiagnostic`). |
| `src/core/undo-store.ts`, `src/core/ui/UndoBanner.tsx`, `src/core/ui/ScreenHeader.tsx` | created | Added global transient undo state + `no-slop-ui` bottom undo strip and reusable `ScreenHeader`. |
| `src/core/attachment-keys.ts`, `src/core/attachments.ts`, `src/core/ui/ImageViewerModal.tsx`, `src/core/index.ts` | created / modified | Migrated to relative `attachments/<ULID>.<ext>` keys, pure key normalizer, `resolveAttachmentUri()`, and `cleanupOrphanedAttachments()`. |
| `src/modules/accounts/repo.ts`, `src/modules/accounts/service.ts` | modified | Replaced full-history `listBalanceTransactionSlices()` with SQL `GROUP BY` balance delta queries (`getAccountNetDeltasByAccountId`). |
| `src/modules/transactions/repo.ts`, `service.ts`, `schema.ts`, `manifest.ts`, `index.ts` | modified | Converted `getMonthTotals` to SQL `GROUP BY` and `listTransactionsForMonth` to SQL `LEFT JOIN`; added `restoreTransaction`, trash queries, `purgeTransaction`, and `/trash` manifest route/setting. |
| `src/modules/transactions/ui/RecentlyDeletedScreen.tsx`, `src/app/trash.tsx` | created | Added 30-day Recently Deleted screen with one-tap restore and permanent purge confirmation sheet. |
| `src/modules/transactions/ui/LedgerScreen.tsx`, `TransactionDetailScreen.tsx` | modified | Wired `<UndoBanner />`, `useUndoStore`, `resolveAttachmentUri`, `shouldShowMonthlyBackupReminder` from `@/modules/export`, and `recordDiagnostic`. |
| `src/modules/budgets/progress.ts`, `repo.ts`, `service.ts`, `index.ts`, `ui/BudgetsScreen.tsx` | modified | Implemented bounded 12-month rollover carry-over math (`getMonthlyExpenseSpendHistoryByCategory`), `restoreBudget`, undo banner, and base-limit edit/display. |
| `src/modules/recurring/repo.ts`, `service.ts`, `index.ts`, `ui/RecurringScreen.tsx` | modified | Added `restoreRecurringRule` and undo banner on rule deletion. |
| `src/modules/export/repo.ts`, `serializer.ts`, `service.ts`, `index.ts`, `ui/ExportImportScreen.tsx` | modified | Added pre-restore cross-table FK validation, portable attachment key normalization, and "Clean unused receipt files" action. |
| `src/modules/notification/repo.ts`, `service.ts`, `manifest.ts` | modified | Aggregated today/month totals in SQL, honored lock-screen/budget settings, and switched inline save feedback restore to native 3s `TIME_INTERVAL` scheduling. |
| `src/modules/settings/schema.ts`, `service.ts`, `index.ts`, `ui/MoreScreen.tsx` | modified | Added notification lock-screen/budget toggles and `LAST_ACCOUNT_BY_TYPE` setting with diagnostic error surfacing. |
| `src/modules/capture/service.ts`, `ui/CaptureScreen.tsx` | modified | Remembered last used account per transaction type, resolved relative attachment URIs, and surfaced context load errors. |
| `src/app/_layout.tsx` | modified | Throttled foreground resume refresh (`15s` cooldown), triggered `purgeExpiredDeletedTransactions()` on startup, and recorded diagnostics instead of silent catches. |
| `src/core/__tests__/phase7.test.ts` | created | Added 4 unit tests covering budget rollover math, portable attachment keys, backup FK validation, and diagnostics ring buffer. |

## Verification
- `npm.cmd run typecheck` (`tsc --noEmit`): passed with exit code `0` after final edit.
- `npm.cmd test` (`vitest run`, executed with `BypassSandbox: true` due to Windows sandbox EPERM on `node_modules\.vite-temp`): passed **7/7 test files, 39/39 tests** (`core.test.ts`, `phase2.test.ts`..`phase7.test.ts`) after final edit.
- UI audit: Checked `RecentlyDeletedScreen.tsx`, `UndoBanner.tsx`, `ScreenHeader.tsx`, `BudgetsScreen.tsx`, `ExportImportScreen.tsx`, and `MoreScreen.tsx` against [no-slop-ui](../../.agents/.skills/no-slop-ui/SKILL.md) Step 4 checklist.

## Follow-ups & Open Risks
- Test Drizzle migration `0002_whole_hardball.sql`, `TIME_INTERVAL` feedback restore, and `RecentlyDeletedScreen` on physical Moto G54 Android 14 hardware.
- Remaining optional Phase 7 / architecture follow-ups: ZIP attachment archive export, splitting oversized screen files (`LedgerScreen.tsx`, `TransactionDetailScreen.tsx`, `RecurringScreen.tsx`) below `<= 300` lines, and upgrading Vitest SQLite mock to an in-memory SQLite driver.
