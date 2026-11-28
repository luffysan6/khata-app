---
type: module
module: accounts
status: active
tags:
  - module
  - accounts
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `accounts`

> Back to [[Home]]

## Purpose
Manages user accounts (`cash`, `bank`, `upi`, `card`), opening balances, archive/unarchive state, SQL-computed account balances derived from transactions & transfers, and declarative default seeding (`seedAccountsIfEmpty`).

## Key Files
- `src/modules/accounts/{db,index,manifest,repo,service,balance,schema}.ts`
- `src/modules/accounts/ui/AccountsScreen.tsx` (276 lines), `components/AccountListRow.tsx`, `sheets/AccountFormSheet.tsx`

## Known Scalability & Quality Notes
- Fixed full-table JS scan in Phase 7: `getAccountNetDeltasByAccountId()` aggregates inflows, outflows, and transfers in SQLite (`GROUP BY`).
- Moved `accounts` Drizzle table into `src/modules/accounts/db.ts`, registered `seedAccountsIfEmpty` on `accountsModuleManifest`, and decomposed `AccountsScreen.tsx` cleanly into `AccountListRow` & `AccountFormSheet` using shared `<FloatingAddButton />` and `recordDiagnostic` error reporting.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]
