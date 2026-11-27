---
type: decision
id: ADR-0003
date: 2026-11-27
status: accepted
tags:
  - adr
  - scalability
  - sqlite
  - architecture
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[features/phase-8-search-tags-and-insights]]"
affected_modules:
  - "[[modules/core]]"
  - "[[modules/accounts]]"
  - "[[modules/transactions]]"
  - "[[modules/capture]]"
  - "[[modules/export]]"
  - "[[modules/budgets]]"
  - "[[modules/recurring]]"
  - "[[modules/notification]]"
---

# ADR-0003: SQL-Side Aggregation, Modular Schema Ownership & Screen Decomposition

> Back to [[Home]] · Recorded in [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]

## Status
`accepted` (architectural target documented in [architecture-scalability-guide.md](../../docs/architecture-scalability-guide.md))

## Context
A full code audit of v0.1.0 surfaced scalability and modularity regressions relative to `docs/expense-tracker-spec.yaml`:
- [[modules/accounts|accounts]] (`listBalanceTransactionSlices`) and [[modules/transactions|transactions]] (`getMonthTotals`) fetch raw rows into JS for aggregation instead of aggregating in SQL, creating `O(N)` memory/CPU scaling bottlenecks over multi-year histories.
- Missing partial composite indexes (`WHERE deleted_at IS NULL`) and missing `transactions.recurring_id` index.
- [[modules/core|core]] owns all 7 Drizzle tables in `src/core/db/schema.ts`, while [[modules/export|export]] hardcodes every module table, violating *"adding a module = a new folder + one line in the registry"*.
- Cross-module coupling (`CaptureScreen` importing `NotificationPermissionBanner` from [[modules/notification|notification]], `LedgerScreen` duplicating backup reminder math from [[modules/export|export]], `src/app/_layout.tsx` calling 4 modules directly without throttling foreground resume).
- Oversized monolithic screens (`LedgerScreen.tsx` 945 lines, `TransactionDetailScreen.tsx` 787, `RecurringScreen.tsx` 775, `CaptureScreen.tsx` 680, `BudgetsScreen.tsx` 633, `AccountsScreen.tsx` 608).
- Empty `expo-sqlite` stub in `src/core/__tests__/mocks/expo-sqlite.ts`, leaving SQL queries untested against real SQLite.

## Options Considered
1. **Immediate big-bang rewrite**: High risk of regressions and delays upcoming feature delivery.
2. **Codify strict target architecture now and execute incrementally alongside Phases 7–9**: Preserves working app while eliminating bottlenecks first (SQL aggregations + indexes -> real SQLite test harness -> registry slots/backup contributors -> screen decomposition -> decentralized `db.ts`).

## Decision
Adopt Option 2 as binding workspace engineering guidance in `AGENTS.md` and `docs/architecture-scalability-guide.md`:
1. All balance, monthly total, budget spend, and search queries MUST aggregate/join/filter in SQL (with partial indexes and `FTS5` for Phase 8 search).
2. `ModuleManifest` / `ModuleRegistry` will host UI banner slots, throttled foreground resume hooks, and `backupTable` / `seed` contributors.
3. Screen files target `<= 250–300` lines by extracting `ui/components/`, `ui/sheets/`, and `hooks/`.
4. Drizzle table definitions will migrate into per-module `db.ts` files aggregated by `src/core/db/schema.ts`.
5. Repository tests will move to a real in-memory SQLite Vitest harness.

## Consequences
- Every new feature in [[features/phase-7-reliability-and-undo|Phase 7]], [[features/phase-8-search-tags-and-insights|Phase 8]], and [[features/phase-9-splits-importer-and-currency|Phase 9]] lands on clean modular boundaries without worsening monolithic screen or query debt.
- Existing v0.1.0 debt is explicitly tracked per module note in `.agent-logs/modules/`.

## Affected Modules
- [[modules/core]]
- [[modules/accounts]]
- [[modules/transactions]]
- [[modules/capture]]
- [[modules/budgets]]
- [[modules/notification]]
- [[modules/recurring]]
- [[modules/export]]
