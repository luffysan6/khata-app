---
type: decision
id: ADR-0004
date: 2026-11-27
status: accepted
tags:
  - adr
  - phase-7
  - budgets
  - attachments
  - notification
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[features/phase-7-reliability-and-undo]]"
affected_modules:
  - "[[modules/budgets]]"
  - "[[modules/core]]"
  - "[[modules/notification]]"
  - "[[modules/export]]"
  - "[[modules/transactions]]"
---

# ADR-0004: Phase 7 Budget Rollover Policy, Portable Attachment Keys & Native Feedback Restore

> Back to [[Home]] · Recorded in [[sessions/2026-11-27-phase-7-implementation]]

## Status
`accepted`

## Context
Implementing [[features/phase-7-reliability-and-undo|Phase 7]] surfaced three concrete behavioral choices that affect data invariants and Android reliability:
1. **Budget rollover semantics**: `budgets.rollover` existed in schema/UI with no carry-over policy defined.
2. **Attachment URI portability & test purity**: Storing OS-specific `file://` URIs breaks backup portability across installs, and coupling string key normalization to `expo-file-system` breaks pure Node Vitest runs.
3. **Headless inline notification feedback**: `setTimeout(..., 2500)` in JS cannot reliably restore the summary notification after Android stops a background `expo-task-manager` execution.

## Decision
1. **Bounded Net Cumulative Budget Rollover (`MAX_ROLLOVER_LOOKBACK_MONTHS = 12`)**:
   - When `rollover === true`, compute cumulative `(baseLimitMinor - spentMinor)` across completed months from `max(startOfMonth(createdAt), targetMonth - 12 months)` up to `targetMonth - 1`.
   - Both unused surplus and overspending carry forward (`effectiveLimitMinor = baseLimitMinor + carryOverMinor`).
   - Fetched in a single bounded SQL conditional-sum query (`getMonthlyExpenseSpendHistoryByCategory`) using exact local `date-fns` month timestamps.
2. **Portable Relative Attachment Keys (`attachments/<ULID>.<ext>`)**:
   - Persist relative keys in SQLite and normalize on JSON backup serialization/validation via pure `toPortableAttachmentKey()` in `src/core/attachment-keys.ts` (zero Expo native runtime dependencies).
   - Resolve absolute filesystem URIs at display/file boundaries via `resolveAttachmentUri()`, retaining fallback support for legacy `file://` / `content://` paths.
3. **Native OS Alarm Restore for Inline Notification Feedback**:
   - Pre-set `feedbackLockUntil` before `createTransaction()` in `handleInlineNotificationResponse` so the synchronous `transaction.created` event listener does not overwrite the `"Saved ₹..."` title.
   - Schedule a 3-second one-shot `TIME_INTERVAL` replacement under `ONGOING_NOTIFICATION_ID` (`scheduleNativeFeedbackRestore`) so Android's scheduler/AlarmManager restores `"Today ₹X · Month ₹Y"` natively even if the background JS runtime terminates immediately.

## Consequences
- Budget editing (`BudgetsScreen.openEdit`) now edits `baseLimitMinor` rather than the carried-over effective limit.
- JSON backups remain compact and portable for text metadata while cross-table FK references (`accountId`, `toAccountId`, `categoryId`) are validated pre-restore in `export/serializer.ts`; receipt binary archiving (ZIP) remains an additive follow-up.
- Real-device testing on Moto G54 should confirm `TIME_INTERVAL` exactness under Android 14 battery optimizations.

## Affected Modules & Files
- [[modules/budgets]]: `src/modules/budgets/progress.ts`, `src/modules/budgets/repo.ts`, `src/modules/budgets/service.ts`, `src/modules/budgets/ui/BudgetsScreen.tsx`
- [[modules/core]]: `src/core/attachment-keys.ts`, `src/core/attachments.ts`, `src/core/ui/ImageViewerModal.tsx`
- [[modules/export]]: `src/modules/export/serializer.ts`
- [[modules/notification]]: `src/modules/notification/service.ts`, `src/modules/notification/manifest.ts`
