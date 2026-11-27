# Ledger — Feature Roadmap (Post-v1 / Phases 7–10)

> Companion to [`expense-tracker-spec.yaml`](./expense-tracker-spec.yaml) and [`architecture-scalability-guide.md`](./architecture-scalability-guide.md).
> **Non-Negotiable Filter**: Every feature below MUST preserve sub-3-second capture speed, strict local-first privacy (zero network, zero accounts, zero telemetry), deterministic rule-based behavior (zero AI), and [`no-slop-ui`](../.agents/.skills/no-slop-ui/SKILL.md) aesthetics.

---

## Current Baseline (v0.1.0 — Phases 1–6 Complete)

Already shipped in `src/`:
- **Core (`src/core/`)**: Expo SQLite (WAL + FK ON) + Drizzle migrations, ULID IDs, integer paise currency (`formatMoney`), date helpers, typed `EventBus`, `ModuleRegistry`, Light/Dark theme tokens, managed photo attachments, shared sheets/keypad.
- **Capture & Quick Entry**: Sub-3s `CaptureScreen` with custom numeric pad, warm-reset (>30s), `BackHandler.exitApp()`, `expo-quick-actions`, persistent silent notification with inline `Expense`/`Income` reply (`background.ts`) + Android boot receiver (`withBootNotificationReceiver.js`).
- **Deterministic Parser**: 6-step pipeline (`amountRule` including `1.5k`, `explicitSignRule`, `accountTagRule` `@tag`, `intentKeywordRule`, `categoryKeywordRule` with hit-count learning, `defaultsRule`) + `RulesScreen` editor.
- **Core Modules**: `transactions` (monthly ledger, day grouping, filters, detail/edit/duplicate/soft-delete), `accounts` (cash/bank/upi/card, opening balance, transfers, archive), `categories` (most-used-first ordering, archive), `budgets` (monthly category limits, 80%/100% warnings, notification summary line), `recurring` (weekly/monthly/yearly, `auto_post` / `remind_only`, reminders), `export` (CSV, JSON backup + Zod dry-run restore, monthly backup prompt), `settings` (theme, stay-open, biometric/PIN `AppLockGate` guarding `(tabs)`).

---

## Roadmap Guiding Rules

1. **Never slow the Capture critical path.** Any new parsing, tag, split, or insight capability must execute asynchronously *after* save or live outside `/capture` unless it strictly reduces taps/seconds.
2. **Every new domain feature must be additive.** New tables/rules belong to their own module folder (or additive migration) with `ModuleManifest` hooks, never hardcoded inside `core/` or `export/` (see [`architecture-scalability-guide.md`](./architecture-scalability-guide.md)).
3. **Log every phase and ADR in `.agent-logs/`** using Obsidian `[[wikilinks]]` per [`AGENTS.md`](../AGENTS.md).

---

## Phase 7 — Reliability, Undo & Capture Polish (High-Priority Stabilization)

These close functional loose ends already exposed in the v0.1.0 schema and UX without adding complexity.

### 7.1 Undo Toast & Recently Deleted (Trash)
- **Why**: Every table already has `deleted_at`, and `deleteTransaction` performs a soft delete, yet users currently cannot recover an accidental deletion or clean up soft-deleted rows/attachments permanently.
- **Scope**:
  - Show a non-blocking bottom undo bar (`Undo`, 5s timeout) on transaction/budget/recurring rule deletion.
  - Add a **Recently Deleted** screen accessible from `More` showing soft-deleted transactions from the last 30 days with **Restore** and **Delete forever** (which also deletes managed attachments via `deleteManagedAttachment`).
  - Automatic purge of rows older than 30 days (opt-in or quiet maintenance task on app startup).
- **Module**: `transactions` (plus shared `UndoBanner` primitive in `core/ui/`).

### 7.2 True Budget Rollover Math
- **Why**: `budgets.rollover` (`boolean`) is already stored in SQLite (`src/core/db/schema.ts`) and rendered in `BudgetsScreen`, but `getMonthlyBudgetsOverview()` in `src/modules/budgets/service.ts` ignores it.
- **Scope**:
  - When `rollover === true` on a category budget, compute prior month(s) net surplus/deficit since the budget's `createdAt` month (capped or strictly previous-month carry-over — choose exact policy in an ADR before implementing!) and adjust `effectiveLimitMinor = baseLimitMinor + carryOverMinor`.
  - Display breakdown clearly in budget detail/row metadata: `Base ₹5,000 + ₹650 carried`.
  - Keep `rollover: false` identical to current behavior.

### 7.3 Portable Attachment Backups & Relative Paths
- **Why**: `transactions.attachmentUri` currently stores full OS-specific URIs (e.g., `file:///data/user/0/.../attachments/<ULID>.jpg`), which break on device migration/reinstall, and JSON backups do not carry receipt photos.
- **Scope**:
  - Migrate attachment storage convention to store relative attachment keys (`attachments/<ULID>.<ext>`) and resolve absolute URI at runtime via `core/attachments.ts` (preserving backward compatibility for legacy `file://` values).
  - Pre-validate foreign-key referential integrity inside `validateAndSummarizeBackup()` *before* `restoreBackupTransactionally()` executes.
  - Add **Full Archive Export (`.zip` / folder bundle)** containing `backup.json` + `attachments/` alongside existing lightweight JSON & CSV exports.
  - Add an on-demand **Clean orphaned attachments** utility in `export`/`settings`.

### 7.4 Notification Inline Feedback & Background Hardening
- **Why**: `scheduleFeedbackRestore()` in `src/modules/notification/service.ts` uses an in-memory `setTimeout(..., 2500)`, which can be dropped when Android terminates the headless background task (`background.ts`).
- **Scope**:
  - Persist `feedbackUntil` / `lastFeedbackTitle` or schedule a short-lived local/alarm restoration or explicit two-step notification update strategy tested on real Android 14 hardware.
  - Add a **Notification preferences** section in `More`: toggle lock-screen visibility (`PUBLIC` vs `SECRET`), toggle budget line in shade, and quick-test inline parser dry-run in `RulesScreen`.
  - Add an optional **Repeat Last** or **Quick Transfer** shortcut without crowding the 3-action Android notification limit (`Expense`, `Income`, `Details`).

### 7.5 Capture Micro-Ergonomics
- **Scope**:
  - Add lightweight inline arithmetic (`+`, `-`) on `CaptureScreen` (or long-press numeric key option) only if it adds zero visual clutter to the thumb keypad; otherwise keep behind a subtle toggle.
  - Remember **last used account per transaction type** or explicit "Default Account" setting fallback when switching Expense vs Income.
  - Surface concise non-blocking error states instead of silent `.catch(() => undefined)` swallows across screens.

---

## Phase 8 — Search, Batch Triage, Tags & Deterministic Insights

Makes reviewing years of transactions effortless once the daily capture habit scales past hundreds/thousands of rows.

### 8.1 Instant Full-Text Search & Multi-Facet Filter (`search` / `transactions`)
- **Scope**:
  - Add SQLite `FTS5` virtual table (`transactions_fts`) indexing `note`, resolved category name, and account name, kept in sync via SQLite triggers (or service-level transactional updates).
  - Dedicated Search bar / modal from `LedgerScreen` supporting:
    - Text query (merchant/note keywords)
    - Date range presets (`This month`, `Last 30 days`, `Last 3 months`, `This year`, `Custom`)
    - Amount range (`min`–`max`)
    - Type (`Expense` / `Income` / `Transfer`), Source (`app`, `notification`, `recurring`, `import`), Has Attachment, Needs Review
  - Matching total summary bar (`N entries · Total ₹X`) above results.

### 8.2 "Needs Review" Batch Triage Flow
- **Why**: Notification quick-entries with unknown keywords or conflicting intent words (`needsReview = true`) accumulate over busy weeks. Editing them one by one is tedious.
- **Scope**:
  - Tapping the `"N entries need review"` strip offers a **Quick Triage** mode (or inline category pills right in the triage list): tap a category chip -> clears `needsReview`, triggers `learnCategoryKeywordsFromNote()`, advances to next item in one tap per entry.

### 8.3 `#Tags` & Reimbursable / Split-With-Friends Tracking (`tags` module)
- **Why**: Personal expenses often overlap across categories (e.g., `#goa-trip` spans Food + Transport + Stay) or include reimbursable spend (`#reimbursable`, `#split-raj`).
- **Scope**:
  - New self-contained `tags` module owning `tags` and `transaction_tags` tables.
  - Contribute a `TagRule` into the parser via `registerParserRule()` (`250 coffee #work` extracts `work`, keeps or formats cleanly per user preference).
  - Tag picker chip row (collapsible/optional in Capture detail, never mandatory).
  - Filter Ledger & Insights by `#tag`, with optional "Exclude reimbursable" toggle in monthly net calculations.

### 8.4 Deterministic Spending Insights (New `insights` Module)
- **Rules**: Pure SQL aggregations + `no-slop-ui` hairline progress bars & tabular breakdown tables. **No gradients, no chart library bloat, no AI summaries.**
- **Scope**:
  - Month-over-Month category spend comparison (`Food: ₹4,200 · +12% vs Oct`).
  - Safe daily spend pace for active budgets (`₹310/day remaining for 9 days`).
  - Top note keywords / recurring vs discretionary breakdown.
  - Yearly / custom-range income vs expense vs net cashflow table.

---

## Phase 9 — Splits, Local Statement/SMS Importer & Currency Abstraction

### 9.1 Itemized / Multi-Category Split Transactions
- **Why**: One UPI payment of ₹1,850 at a supermarket often covers Groceries (`Food`), Medicine (`Health`), and Household (`Shopping`).
- **Scope**:
  - Additive `transaction_splits` table (`transaction_id`, `category_id`, `amount_minor`, `note`) with strict invariant: `SUM(splits.amount_minor) === transaction.amount_minor`.
  - Keep `CaptureScreen` single-category for speed; allow **"Split by category"** inside `TransactionDetailScreen` (and optionally via a bottom sheet link).
  - Update budget SQL aggregations (`budgets/repo.ts`) and category insights to read splits when present, falling back to `transactions.category_id` otherwise—keeping account balance math completely untouched!

### 9.2 Local CSV / Pasted Bank & UPI Statement Importer (`importer` module)
- **Why**: Catching missed entries from monthly bank/UPI PDFs/CSVs without giving up local-first privacy or adding risky Android `READ_SMS` permissions.
- **Scope**:
  - User picks a `.csv` file (with simple column mapper preset: Date, Description, Debit, Credit) OR pastes raw bank/UPI SMS lines into an offline batch parser sheet.
  - Runs each line through `parser` pipeline + deterministic **deduplication matcher** (same `amountMinor` within ±24h on the target account).
  - Shows a dry-run review checklist (`New`, `Likely duplicate — skip`, `Needs category`) before inserting with `source: 'import'`.

### 9.3 Configurable Currency & Number Grouping
- **Why**: `src/core/money.ts` currently hardcodes `₹` (`DEFAULT_SYMBOL`) and `formatIndianInteger`.
- **Scope**:
  - Introduce a `CurrencyConfig` (`code`, `symbol`, `minorDecimals`, `grouping: 'indian' | 'standard'`) stored in `settings` (`app.currency`), defaulting to `INR / ₹ / 2 / 'indian'`.
  - Generalize `parseRupeesToMinor` -> `parseDecimalToMinor` and `formatMoney` to read config while keeping pure integer minor-unit arithmetic.
  - Note: Multi-currency *per transaction* (FX conversion) stays explicitly out of scope unless a future ADR introduces per-account currencies.

---

## Phase 10 — Optional Power Features (Future Horizon)

Evaluate only after Phases 7–9 are stable on real hardware:
- **Credit Card Billing Cycle View**: Add optional `statementDay` / `dueDay` metadata for `accounts.type === 'card'` to show unbilled vs statement balance (extending v1's plain-account model).
- **Savings Envelopes / Goals**: Virtual allocation targets linked to an account without creating fake transactions.
- **Encrypted Local Backup**: Optional passphrase-encrypted `.ledgerbak` export (local AES-GCM / Argon2id or standard zip encryption) for safer cloud-drive file storage while still never phoning home.
- **Local Peer/Desktop Sync Ready**: Leverage existing ULIDs + `updatedAt` + `deletedAt` tombstones with an append-only operation log (`sync_ops`) if multi-device local LAN/file sync is ever wanted.

---

## Feature Prioritization Matrix

| Phase | Feature | User Value | Capture Speed Risk | Complexity | Recommended Order |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 7.1 | Undo Toast & Recently Deleted | High | None | Low | 1st |
| 7.3 | Relative Attachment Paths + FK-Safe Restore | High | None | Medium | 2nd |
| 7.2 | Budget Rollover Math | Medium | None | Low | 3rd |
| 7.4 | Notification Reliability & Preferences | High | Positive | Medium | 4th |
| 8.1 | FTS5 Search & Multi-Facet Filters | Very High | None | Medium | 5th |
| 8.2 | Needs-Review Batch Triage | High | Positive | Low | 6th |
| 8.3 | `#Tags` & Reimbursable Filter | High | Minimal (optional) | Medium | 7th |
| 8.4 | Deterministic Spending Insights | High | None | Medium | 8th |
| 9.1 | Itemized Category Splits | Medium | None (detail-only) | Medium | 9th |
| 9.2 | Local CSV / Pasted Statement Importer | Medium-High | None | High | 10th |
| 9.3 | Configurable Currency & Grouping | Medium | None | Low-Medium | 11th |
