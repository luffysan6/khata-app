---
type: feature
phase: phase-9
status: completed
tags:
  - feature
  - phase-9
  - splits
  - importer
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0006-phase9-splits-importer-currency]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
---

# Feature Track: Phase 9 — Itemized Splits, Local Importer & Currency Abstraction

> Back to [[Home]] · Full spec: [feature-roadmap.md](../../docs/feature-roadmap.md)

## Goal & Principles Check
Support real-world multi-category receipts, offline statement reconciliation, and configurable currency formatting without complicating the sub-3s Capture path.

## Planned Deliverables
- [x] **9.1 Itemized / Split Transactions**: `transaction_splits` table (`SUM(splits) === transaction.amount_minor`), detail-screen `SplitEditorSheet`, budget & insights SQL split attribution.
- [x] **9.2 Local CSV / Pasted Statement Importer**: New [[modules/importer|importer]] module running user-selected CSVs or pasted bank/UPI SMS lines through `parser` with ±24h deduplication preview and coalesced `transactions.bulkChanged` emission.
- [x] **9.3 Configurable Currency & Grouping**: Generalized `core/money.ts`, keypad, and `parser` around `CurrencyConfig` (`app.currency` stored in [[modules/settings|settings]], defaulting to INR `₹` / `'indian'`).

## Affected Modules
- [[modules/transactions]] · [[modules/splits]] · [[modules/importer]] · [[modules/budgets]] · [[modules/insights]] · [[modules/parser]] · [[modules/core]] · [[modules/settings]]

## Linked Decisions & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0006-phase9-splits-importer-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-9-implementation]]
