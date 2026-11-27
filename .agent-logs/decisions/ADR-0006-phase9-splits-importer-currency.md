---
type: decision
id: ADR-0006
date: 2026-11-27
status: accepted
tags:
  - adr
  - phase-9
  - splits
  - importer
  - currency
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]"
affected_modules:
  - "[[modules/core]]"
  - "[[modules/splits]]"
  - "[[modules/importer]]"
  - "[[modules/budgets]]"
  - "[[modules/insights]]"
  - "[[modules/parser]]"
  - "[[modules/settings]]"
  - "[[modules/transactions]]"
---

# ADR-0006: Phase 9 Itemized Splits Attribution, Local Statement Importer & Currency Abstraction

> Back to [[Home]] · Recorded in [[sessions/2026-11-27-phase-9-implementation]]

## Status
`accepted`

## Context
Implementing [[features/phase-9-splits-importer-and-currency|Phase 9]] added three orthogonal features that could easily bloat `/capture`, duplicate parser work, or corrupt category vs account sums:
1. Splitting a transaction across categories (`Groceries` + `Health` + `Shopping`) must change category-level budget/insight spend without affecting account balances or double-counting unsplit vs split rows.
2. Importing CSV statements or pasted bank/UPI SMS lines should classify categories with learned rules while avoiding O(N) SQLite lookups and N individual `transaction.created` event floods.
3. Moving away from hardcoded `₹` and Indian grouping must remain 100% integer minor-unit math and keep synchronous callers (`formatMoney` in notification summaries, budgets, lists, tests) working seamlessly.

## Decision
1. **Modular `splits` Ownership + Exclusive Dual-Query SQL Attribution**:
   - `src/modules/splits/db.ts` defines `transaction_splits` (`ON DELETE CASCADE` to `transactions.id`, aggregated by `src/core/db/schema.ts`, migration `0004_chunky_switch.sql`) and contributes `splitsBackupContributors` via `ModuleManifest.backupTables`.
   - `validateSplitsForTotal()` strictly requires either `[]` (single-category mode) or `>= 2` positive lines whose sum equals parent `amountMinor`.
   - `budgets/repo.ts` and `insights/repo.ts` combine unsplit expense rows (`NOT EXISTS` active split) with active `transaction_splits` rows via indexed SQL queries, keeping account balances (`accounts/repo.ts`) and monthly totals reading `transactions.amount_minor` untouched.
   - Presentational `SplitEditorSheet` lives in `src/core/ui/` (mirroring `TagSelectSheet`) so `TransactionDetailScreen` keeps Capture single-category and sub-3s fast.
2. **Offline `importer` Module with O(1) Parser Context & Bounded ±24h Dedup**:
   - `src/modules/parser/service.ts` exposes `loadParserContext()` so `importer` fetches rules/categories once and runs synchronous `runParserPipeline()` in memory across all parsed CSV/SMS rows.
   - Deduplication (`matchDuplicatesAgainstExisting`) queries only `[minDate - 24h, maxDate + 24h]` on the target account using `transactions_active_account_idx`.
   - Commits insert in a single `db.transaction`, refresh FTS5 once (`refreshSearchIndex()`), and emit batched `transactions.bulkChanged` instead of N `transaction.created` events.
3. **Zero-Dependency `CurrencyConfig` Runtime Singleton + `useCurrencyStore` Hydration**:
   - `src/core/money.ts` tracks active `CurrencyConfig` (`code`, `symbol`, `minorDecimals: 0 | 2`, `grouping: 'indian' | 'standard'`, defaulting to `INR / ₹ / 2 / 'indian'`) with pure integer formatting/parsing (`parseDecimalToMinor`), while `src/core/currency-store.ts` exposes reactive `useCurrencyConfig()` hydrated on app launch (`_layout.tsx`) and notification background wakes from `app.currency` (`SETTING_KEYS.CURRENCY_CONFIG`).

## Consequences
- JSON backups remain forward/backward compatible with `transactionSplits` in `moduleTables`.
- Multi-category splits reconcile to the exact minor unit across Ledger, Search, Budgets, and Insights.
- Changing currency or number grouping updates Capture, keypad inputs, Detail, Ledger, Budgets, Search, Insights, and ongoing notifications without floating-point arithmetic.
