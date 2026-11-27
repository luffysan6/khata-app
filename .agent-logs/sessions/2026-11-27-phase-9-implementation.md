---
type: session
date: 2026-11-27
status: completed
tags:
  - session
  - phase-9
  - splits
  - importer
  - currency
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-fix-tags-parser-circular-startup]]"
  - "[[decisions/ADR-0006-phase9-splits-importer-currency]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[modules/core]]"
  - "[[modules/splits]]"
  - "[[modules/importer]]"
  - "[[modules/budgets]]"
  - "[[modules/insights]]"
  - "[[modules/parser]]"
  - "[[modules/settings]]"
  - "[[modules/transactions]]"
files_changed:
  - src/core/money.ts
  - src/core/currency-store.ts
  - src/core/index.ts
  - src/core/db/schema.ts
  - src/core/ui/keypad-utils.ts
  - src/core/ui/NumericKeypad.tsx
  - src/core/ui/SheetHeader.tsx
  - src/core/ui/SplitEditorSheet.tsx
  - drizzle/0004_chunky_switch.sql
  - drizzle/migrations.js
  - drizzle/meta/_journal.json
  - drizzle/meta/0004_snapshot.json
  - src/modules/splits/db.ts
  - src/modules/splits/schema.ts
  - src/modules/splits/repo.ts
  - src/modules/splits/service.ts
  - src/modules/splits/manifest.ts
  - src/modules/splits/index.ts
  - src/modules/importer/csv.ts
  - src/modules/importer/sms-parser.ts
  - src/modules/importer/dedup.ts
  - src/modules/importer/schema.ts
  - src/modules/importer/repo.ts
  - src/modules/importer/service.ts
  - src/modules/importer/manifest.ts
  - src/modules/importer/index.ts
  - src/modules/importer/ui/ImporterScreen.tsx
  - src/modules/importer/ui/components/ImportPreviewRow.tsx
  - src/modules/importer/ui/sheets/CsvColumnMapSheet.tsx
  - src/app/import.tsx
  - src/app/_layout.tsx
  - src/modules/index.ts
  - src/modules/settings/schema.ts
  - src/modules/settings/service.ts
  - src/modules/settings/index.ts
  - src/modules/settings/ui/CurrencyPickerSheet.tsx
  - src/modules/settings/ui/MoreScreen.tsx
  - src/modules/parser/types.ts
  - src/modules/parser/rules.ts
  - src/modules/parser/service.ts
  - src/modules/parser/index.ts
  - src/modules/notification/service.ts
  - src/modules/budgets/repo.ts
  - src/modules/budgets/ui/BudgetsScreen.tsx
  - src/modules/insights/repo.ts
  - src/modules/insights/ui/InsightsScreen.tsx
  - src/modules/accounts/ui/AccountsScreen.tsx
  - src/modules/recurring/ui/RecurringScreen.tsx
  - src/modules/tags/ui/TagsScreen.tsx
  - src/modules/capture/ui/CaptureScreen.tsx
  - src/modules/transactions/repo.ts
  - src/modules/transactions/ui/components/TransactionListRow.tsx
  - src/modules/transactions/ui/LedgerScreen.tsx
  - src/modules/transactions/ui/SearchScreen.tsx
  - src/modules/transactions/ui/TransactionDetailScreen.tsx
  - src/core/__tests__/phase9.test.ts
---

# Session: Phase 9 Implementation — Itemized Splits, Local Importer & Configurable Currency

> Back to [[Home]] · Implements [[features/phase-9-splits-importer-and-currency]]

## Context & Goal
Implement all three Phase 9 deliverables from [feature-roadmap.md](../../docs/feature-roadmap.md):
- **9.1 Itemized / Multi-Category Split Transactions**
- **9.2 Local CSV / Pasted Bank & UPI Statement Importer (`importer` module)**
- **9.3 Configurable Currency & Number Grouping**

## Summary of Updates
- **9.3 Configurable Currency & Grouping**:
  - Generalized `src/core/money.ts` around `CurrencyConfig` (`CURRENCY_PRESETS`, `formatStandardInteger`, `formatIntegerWithGrouping`, `parseDecimalToMinor`, `parseMoneyInputToMinor`, `getActiveCurrencyConfig`/`setActiveCurrencyConfig`) while preserving pure integer minor-unit arithmetic and backwards-compatible `parseRupeesToMinor`.
  - Added `useCurrencyConfig()` store (`src/core/currency-store.ts`), decimal-aware keypad behavior (`keypad-utils.ts`, `NumericKeypad.tsx`), `CurrencyPickerSheet.tsx`, and `app.currency` persistence in `settings`, hydrated at app startup (`src/app/_layout.tsx`) and notification execution (`notification/service.ts`).
  - Extended parser `amountRule` & `parseAmountTokenToMinor` for multi-currency symbols and 0/2 decimals (`src/modules/parser/rules.ts`), and wired reactive currency labels/displays across UI screens.
- **9.1 Itemized Category Splits**:
  - Created `splits` module (`src/modules/splits/`) owning `transaction_splits` (`drizzle/0004_chunky_switch.sql`), enforcing strict `SUM(splits.amountMinor) === transaction.amountMinor` validation (`validateSplitsForTotal`), and contributing `splitsBackupContributors` (`transactionSplits` backup/FK validation).
  - Updated `budgets/repo.ts` (`getMonthlyExpenseSpendHistoryByCategory`, `getExpenseSpendByCategoryForMonth`) and `insights/repo.ts` (`getCategorySpendComparison`) to aggregate itemized `transaction_splits` plus unsplit transactions via SQL without affecting account balances, and updated `transactions/repo.ts` category filtering.
  - Added shared `SheetHeader` and `SplitEditorSheet` in `src/core/ui/` and integrated split editing cleanly into `TransactionDetailScreen` plus split summary titles in `LedgerScreen` and `SearchScreen` via `TransactionListRow`.
- **9.2 Local CSV / Pasted Statement Importer**:
  - Created `importer` module (`src/modules/importer/` + `/import` route) with RFC-4180 CSV parsing, column header inference, manual column mapping (`CsvColumnMapSheet.tsx`), flexible date parsing, multi-line bank/UPI SMS parsing (`sms-parser.ts`), ±24h duplicate detection on target account (`dedup.ts`), `O(1)` batch parser reuse (`loadParserContext()`), atomic SQLite batch inserts (`source: 'import'`) with `refreshSearchIndex()`, and coalesced `EventBus` refreshes.

## Decisions Made
- [[decisions/ADR-0006-phase9-splits-importer-currency|ADR-0006: Phase 9 Itemized Splits Attribution, Local Statement Importer & Currency Abstraction]]

## Modules & Features Touched
- Modules: [[modules/core]], [[modules/splits]], [[modules/importer]], [[modules/budgets]], [[modules/insights]], [[modules/parser]], [[modules/settings]], [[modules/transactions]]
- Features: [[features/phase-9-splits-importer-and-currency]]

## File-by-File Changes

| File | Action | Summary of Change & Reason |
| :--- | :--- | :--- |
| `src/core/money.ts`, `currency-store.ts`, `index.ts` | modified / created | Configurable `CurrencyConfig`, grouping helpers, `parseDecimalToMinor`, `useCurrencyConfig` |
| `src/core/ui/keypad-utils.ts`, `NumericKeypad.tsx` | modified | Decimal enable/disable & currency symbol/grouping support for custom keypad |
| `src/core/ui/SheetHeader.tsx`, `SplitEditorSheet.tsx` | created | Reusable sheet header & presentational multi-category split editor (`no-slop-ui`) |
| `src/core/db/schema.ts`, `drizzle/0004_chunky_switch.sql` | modified / created | Registered `transaction_splits` table and generated SQLite migration (`10 tables`) |
| `src/modules/splits/*` | created | Self-contained splits module (`db.ts`, `schema.ts`, `repo.ts`, `service.ts`, `manifest.ts`, `index.ts`) |
| `src/modules/importer/*`, `src/app/import.tsx` | created | Offline CSV & bank/UPI SMS statement importer (`/import`) with ±24h dedup preview |
| `src/modules/index.ts`, `src/app/_layout.tsx` | modified | Registered `splitsModuleManifest` & `importerModuleManifest`; hydrated `useCurrencyStore` on boot |
| `src/modules/settings/*` | modified / created | Added `CURRENCY_CONFIG` setting, `CurrencyPickerSheet.tsx`, and More row |
| `src/modules/parser/*`, `notification/service.ts` | modified | Added `loadParserContext()`, currency symbol/decimal parsing, and notification currency hydration |
| `src/modules/budgets/*`, `insights/repo.ts` | modified | Split-aware SQL spend queries (`unsplit UNION splits`) + bulk change refresh |
| `src/modules/transactions/*`, `accounts/*`, `recurring/*`, `tags/*`, `capture/*` | modified | `SplitEditorSheet` & split summaries in Detail/Ledger/Search, dynamic currency labels & reactive hooks |
| `src/core/__tests__/phase9.test.ts` | created | Focused unit tests covering currency/grouping, split sum invariants/FK validation, CSV/SMS parsing, and ±24h dedup |

## Verification
- `npm.cmd run db:generate` (outside sandbox): generated `drizzle/0004_chunky_switch.sql` (`10 tables`), exit `0`.
- `npm.cmd run typecheck` (`tsc --noEmit`): `0` errors, exit `0`.
- Module DAG static runtime import check (`check-dag.mjs`): `Module runtime cycles: NONE`.
- `npm.cmd test` (`vitest run`, outside sandbox due to Windows `EPERM` on `node_modules/.vite-temp`): `Test Files 9 passed (9)`, `Tests 48 passed (48)`.
- `npx.cmd expo export --platform android --no-bytecode` (outside sandbox): bundled `index.ts` (`2534 modules`, `56911ms`), exit `0`.

## Follow-ups & Open Risks
- Test migration `0004_chunky_switch.sql`, itemized splits, CSV/SMS import preview, and currency/grouping switches (especially 0-decimal `JPY`) on Moto G54 hardware.
- Next horizon: Phase 10 optional power features (credit card cycle, savings goals, encrypted backups, peer sync) in [feature-roadmap.md](../../docs/feature-roadmap.md) as needed.
