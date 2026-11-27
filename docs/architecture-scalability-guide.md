# Architecture & Scalability Engineering Guide

> Actionable instructions for restructuring `working-title-ledger` (`Ledger`) for long-term code maintainability, strict module isolation, and smooth performance at 10,000–100,000+ local transactions.

---

## 1. Current Structural Audit (Observed Reality vs Target)

While the v0.1.0 codebase cleanly separates `core/` and `modules/`, inspection of `src/` shows concrete structural debts that will cause friction as new phases land:

1. **Centralized Monolith Dependencies**:
   - `src/core/db/schema.ts` holds all 7 tables centrally instead of modules owning their Drizzle table definitions (`docs/expense-tracker-spec.yaml` specifies `modules/<name>/schema.ts` owns module tables).
   - `src/modules/export/repo.ts` and `src/modules/export/schema.ts` hardcode all 7 tables directly, so adding a module (`tags`, `insights`, `splits`) forces editing `export` internals.
   - `src/app/_layout.tsx` directly imports services from `capture`, `notification`, `recurring`, and `settings`.
   - `src/app/(tabs)/_layout.tsx` hardcodes the 4 tabs instead of consuming `moduleRegistry.getTabs()`.
2. **Cross-Module Direct Coupling & Logic Duplication**:
   - `src/modules/capture/ui/CaptureScreen.tsx` directly imports `NotificationPermissionBanner` from `@/modules/notification`.
   - `src/modules/transactions/ui/LedgerScreen.tsx` duplicates monthly backup reminder logic already written in `src/modules/export/service.ts` (`shouldShowMonthlyBackupReminder`), and duplicates capture settings (`stayOpenAfterSave`, `re-post notification`) also rendered in `MoreScreen.tsx`.
   - `CaptureScreen.tsx` and `TransactionDetailScreen.tsx` duplicate numeric-keypad amount state, attachment staging/cleanup, and transfer account validation.
3. **Full-Table In-Memory SQLite Scans (O(N) Data Scaling Risk)**:
   - `src/modules/accounts/repo.ts` (`listBalanceTransactionSlices`) pulls **every non-deleted transaction row in the DB** into JS and filters per account (`O(accounts * transactions)`).
   - `src/modules/transactions/repo.ts` (`getMonthTotals`) fetches every transaction in the month to JS just to sum income/expense, and `listTransactionsForMonth` performs 3 separate queries and joins in JS.
   - `src/app/_layout.tsx` calls `materializeDueRecurringRules().then(() => refreshOngoingNotification())` on **every** `AppState` `'active'` transition without throttling or checking staleness.
   - `recurring/repo.ts` (`hasRecurringOccurrence`) queries `(recurring_id, occurred_at)` without an index on `recurring_id`.
4. **Oversized UI Files & Silent Error Swallowing**:
   - Screen files have grown into 386–945 line monoliths (`LedgerScreen.tsx` 945 lines, `TransactionDetailScreen.tsx` 787, `RecurringScreen.tsx` 775, `CaptureScreen.tsx` 680, `BudgetsScreen.tsx` 633, `AccountsScreen.tsx` 608, `RulesScreen.tsx` 484).
   - Screens routinely end async calls with `.catch(() => undefined)`, hiding database/storage failures from both users and diagnostics.
5. **Test & Rule Configuration Gaps**:
   - `src/core/__tests__/mocks/expo-sqlite.ts` is a 5-line no-op stub, leaving SQL queries, Drizzle migrations, FK checks, and transactional restores untested against real SQLite.
   - Root instructions lived in `Agent.md` instead of Antigravity's auto-discovered `AGENTS.md`, and `.agents/.skills` used a leading dot.

---

## 2. Target Scalable Architecture

### 2.1 Module Directory Standard

Every module in `src/modules/<name>/` MUST follow this structure as it grows:

```text
src/modules/<name>/
├── index.ts          # ONLY public API exported to other modules & src/app/
├── manifest.ts       # ModuleManifest (tabs, routes, lifecycle, event handlers, contributors)
├── db.ts             # Drizzle table definitions owned by this module (re-exported to core schema registry)
├── schema.ts         # Zod input/output schemas & TypeScript domain interfaces
├── repo.ts           # Pure SQL/Drizzle queries (aggregates in SQL; zero UI/navigation imports)
├── service.ts        # Business logic, validation, EventBus emissions (zero React/RN imports)
├── hooks/            # Optional React hooks connecting UI to service/events
├── ui/
│   ├── <Name>Screen.tsx        # Thin screen composition (target <= 250 lines)
│   ├── components/             # Focused row/header/strip components (<= 150 lines each)
│   └── sheets/                 # Bottom sheets / dialogs isolated from the main screen
└── __tests__/        # Unit + SQLite integration tests for this module
```

### 2.2 Enforced Dependency Boundaries

Follow a strict Directed Acyclic Graph (DAG):

```text
src/app/*            -> may import @/core and @/modules/<name> (index.ts only)
src/modules/<name>/* -> may import @/core and @/modules/<other> (index.ts only; prefer EventBus/Registry)
src/core/*           -> NEVER imports from src/modules/* or src/app/*
```

**Hard rules for cross-module features**:
- **Never** import a UI component from one feature module into another feature module (e.g., `capture` must not import from `notification`). Instead:
  - Expose UI extension slots on `ModuleRegistry` (e.g., `slot: 'capture.banner' | 'ledger.banner' | 'more.row'`), OR
  - Keep pure presentational primitives in `src/core/ui/` and feed them data via `ModuleRegistry` contributors.
- **Never** duplicate business logic in UI files (`LedgerScreen.tsx` calling `shouldShowMonthlyBackupReminder` via a contributor or `export` public service, never re-implementing 30-day math inline).
- **Never** bypass `index.ts` (e.g., `@/modules/accounts/repo` is forbidden outside `accounts/`).

### 2.3 Upgrading `ModuleManifest` & `ModuleRegistry`

Extend `src/core/registry.ts` so `src/app/_layout.tsx` and `src/modules/export/` stay decoupled as new modules are added:

1. **Lifecycle Hooks**:
   - `onAppReady?: () => Promise<void> | void`
   - `onForegroundResume?: (ctx: { elapsedMs: number; cold: boolean }) => Promise<void> | void` (throttled in `_layout.tsx` so rapid app switching does not rerun recurring materialization repeatedly).
   - `quickActions?: Array<{ id: string; title: string; icon: string; route: string; params?: Record<string, string> }>`
2. **UI Slot Contributors**:
   - `bannerContributors?: Array<{ slot: 'capture.top' | 'ledger.top'; order: number; render: () => ReactNode }>` — eliminates direct `CaptureScreen -> NotificationPermissionBanner` and `LedgerScreen -> backup reminder` coupling.
3. **Backup & Seed Contributors**:
   - `backupTable?: { key: string; version: number; exportRows: () => Promise<unknown[]>; validateRows: (rows: unknown[]) => ValidationResult; restoreRows: (tx: DbTx, rows: unknown[]) => Promise<void>; order: number }`
   - `seed?: (db: AppDatabase) => Promise<void>`
   This restores the spec rule: *"Adding a module = a new folder + one line in the registry."*
4. **Schema Aggregation (`src/core/db/schema-registry.ts`)**:
   - Each module defines its Drizzle tables in `modules/<name>/db.ts`.
   - `src/core/db/schema.ts` re-exports all module tables into the unified `schema` object for Drizzle (`drizzle.config.ts` points to `src/core/db/schema.ts`), so `drizzle-kit generate` works seamlessly while domain ownership stays in each module.

---

## 3. Data & SQLite Scalability Rules

Design every query assuming **5+ years of daily usage (20,000–100,000 rows)** on mid-range Android hardware (Moto G54 class):

### 3.1 Aggregate in SQL, Never in JavaScript
- **Refactor `accounts/repo.ts`**: Replace `listBalanceTransactionSlices()` with a SQL query computing inflows, outflows, incoming transfers, and outgoing transfers using `SUM(CASE WHEN ...)` grouped by account (or `UNION ALL` + `GROUP BY account_id`).
- **Refactor `transactions/repo.ts` (`getMonthTotals`)**: Use `SELECT type, COALESCE(SUM(amount_minor), 0) ... WHERE ... GROUP BY type` instead of reading every transaction row into JS.
- **Refactor `transactions/repo.ts` (`listTransactionsForMonth`)**: Use SQL `LEFT JOIN` against `accounts` (aliased for `accountId` and `toAccountId`) and `categories` in a single query, returning flat `LedgerTransactionItem` projections directly.
- **Keep O(1) Cached Metadata Where Needed**: Store `lastUsedAccountId` in `settings` (updated on `transaction.created`) with fallback to `findLastUsedAccountId()` so Capture startup doesn't sort the entire `transactions` table.

### 3.2 Indexing & FTS5 Discipline
Add a migration covering missing composite and partial indexes:
- `CREATE INDEX idx_tx_active_occurred ON transactions (occurred_at DESC, created_at DESC) WHERE deleted_at IS NULL;`
- `CREATE INDEX idx_tx_active_account ON transactions (account_id, occurred_at DESC) WHERE deleted_at IS NULL;`
- `CREATE INDEX idx_tx_active_to_account ON transactions (to_account_id, occurred_at DESC) WHERE deleted_at IS NULL;`
- `CREATE INDEX idx_tx_active_category ON transactions (category_id, occurred_at DESC) WHERE deleted_at IS NULL;`
- `CREATE INDEX idx_tx_recurring_occurred ON transactions (recurring_id, occurred_at) WHERE deleted_at IS NULL;`
- `CREATE INDEX idx_tx_needs_review ON transactions (occurred_at DESC) WHERE deleted_at IS NULL AND needs_review = 1;`
- For Phase 8 search: add `transactions_fts` (`FTS5`) indexing `note` (and denormalized `category_name` / `account_name` or joined query) rather than `LIKE '%query%'` full scans.

### 3.3 Pagination & Event Coalescing
- Never load unbounded date ranges into React state or `FlashList`. Support `limit` / `cursor (occurredAt, id)` on search & all-time account ledgers.
- Debounce/coalesce `EventBus` UI reloads: e.g., when a batch import or restore fires 50 inserts, emit a single batch/restore event (`transactions.bulkChanged` or `backup.restored`) rather than emitting `transaction.created` per row (which triggers `learnCategoryKeywordsFromNote` + `refreshOngoingNotification` N times!).

### 3.4 Attachment Portability & Lifecycle
- Store relative paths (`attachments/<ULID>.jpg`) in `transactions.attachment_uri` instead of device-specific `file:///data/user/0/...` URIs; resolve full `File` URI in `core/attachments.ts`.
- Never delete an attachment file on soft-delete (`deleteTransaction`), otherwise Undo/Restore loses the photo; only delete managed files on **permanent purge** or **attachment replacement**.

---

## 4. UI, Component & State Scalability Rules

### 4.1 Decompose Large Screens Immediately
No screen file should exceed ~250–300 lines. Break existing oversized screens into focused pieces as features touch them:
- **`LedgerScreen.tsx` (currently 945 lines)** -> split into `LedgerHeader`, `MonthSummaryStrip`, `LedgerFilterBar`, `LedgerTxRow`, `LedgerDayHeader`, `CaptureOptionsSheet`, and `useLedgerController` hook.
- **`TransactionDetailScreen.tsx` (787) & `CaptureScreen.tsx` (680)** -> extract shared `useTransactionDraft` hook + `TransactionAccountRow` + `TransactionAttachmentRow` into shared components (keeping `CaptureScreen` fast-path zero-bloat).
- **`RecurringScreen.tsx` (775), `BudgetsScreen.tsx` (633), `AccountsScreen.tsx` (608), `RulesScreen.tsx` (484)** -> move add/edit bottom sheets into `ui/sheets/` and list rows into `ui/components/`.

### 4.2 Strict `no-slop-ui` Token Compliance
When refactoring or building new screens:
- **Zero raw typography/spacing magic numbers**: Replace inline `fontWeight: '600'` / `'500'`, `minHeight: 52/56/60`, or `borderRadius: 4` with `theme.typography.*`, `theme.spacing.*`, `theme.radius.*`, and `theme.touch.minTarget`.
- **Motion discipline**: Per `no-slop-ui`, never use entrance animations on static content/lists (`FadeIn` in `TransactionDetailScreen.tsx` should only animate explicit user-driven state transitions or be removed).
- **Screen header & sheet consistency**: Extract a shared `ScreenHeader` and `SheetHeader` primitive in `src/core/ui/` to remove duplicated header styling across 7 screens.

### 4.3 Error Handling & Background Reliability
- **Ban silent `.catch(() => undefined)` on user-facing or persistence paths.** Use a centralized `reportError(scope, err)` helper (local ring-buffer log in `core/diagnostics.ts` viewable in `More -> Diagnostics` if needed, zero network) + inline non-blocking error text/banner when loads or saves fail.
- **Headless Background Task Rules**: Never depend on long JS `setTimeout` inside `expo-task-manager` background callbacks (Android can suspend the headless JS runtime once the task promise resolves). Persist state or schedule a short-delay notification/work trigger explicitly when background feedback restoration is needed.

---

## 5. Testing & Verification Scalability

### 5.1 Real SQLite Testing in Vitest
- Replace the 5-line no-op `src/core/__tests__/mocks/expo-sqlite.ts` for repository/integration tests with a real local SQLite driver (`better-sqlite3` or `sql.js` wrapped in an `expo-sqlite`-compatible adapter for Vitest `node` environment) running actual Drizzle migrations (`drizzle/`).
- Every new repo aggregation query, FTS5 search, rollover calculation, and JSON backup FK validator MUST have real SQLite tests—not mocked arrays.

### 5.2 Automated Architecture Guardrails
Add a lightweight test or lint script checking:
1. **Boundary check**: No file under `src/modules/<A>/` imports `@/modules/<B>/<internal>` (only `@/modules/<B>`).
2. **Core purity check**: No file under `src/core/` imports `@/modules/*` or `@/app/*`.
3. **Service purity check**: No `repo.ts` or `service.ts` imports `react-native` UI components (`View`, `Text`, `Pressable`, `expo-router`).
4. **Vitest temp-dir resilience**: Keep Vitest cache/temp config resilient on Windows/restricted sandboxes (avoid writing outside permitted cache paths when possible).

---

## 6. Recommended Refactoring Execution Order

Execute these incrementally alongside Phase 7 features—never do a "big bang" rewrite that freezes shipping:

1. **Step 1 — Fix Data Bottlenecks First**: Convert `accounts/repo.ts` (`listBalanceTransactionSlices`), `transactions/repo.ts` (`getMonthTotals`, `listTransactionsForMonth`), and add composite partial SQLite indexes + `recurring_id` index.
2. **Step 2 — Introduce Real SQLite Vitest Harness + Architecture Boundary Test**: Lock down invariants before moving files.
3. **Step 3 — Decouple `ModuleManifest` & Shared UI**: Add banner slots, `backupTable` contributor, `onForegroundResume` (throttled), and `ScreenHeader` / `SheetHeader` in `core/ui/`.
4. **Step 4 — Split Giant Screens**: Decompose `LedgerScreen.tsx` and extract shared draft/attachment primitives between `CaptureScreen.tsx` and `TransactionDetailScreen.tsx`.
5. **Step 5 — Decentralize Drizzle Tables**: Move table definitions to `modules/<name>/db.ts` aggregated by `src/core/db/schema.ts`.
