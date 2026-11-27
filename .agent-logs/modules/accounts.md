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
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
---

# Module: `accounts`

> Back to [[Home]]

## Purpose
Manages user accounts (`cash`, `bank`, `upi`, `card`), opening balances, archive/unarchive state, and SQL-computed account balances derived from transactions & transfers.

## Key Files
- `src/modules/accounts/index.ts`
- `src/modules/accounts/manifest.ts`
- `src/modules/accounts/repo.ts` (`getAccountNetDeltasByAccountId`)
- `src/modules/accounts/service.ts`
- `src/modules/accounts/balance.ts`
- `src/modules/accounts/schema.ts`
- `src/modules/accounts/ui/AccountsScreen.tsx` (608 lines)

## Known Scalability & Quality Notes
- Fixed full-table JS scan in Phase 7: `getAccountNetDeltasByAccountId()` now aggregates inflows, outflows, and transfers directly in SQLite (`GROUP BY`).
- `AccountsScreen.tsx` (608 lines) mixes list rows and add/edit sheets in one file; target decomposition into `ui/components/` and `ui/sheets/`.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]]
