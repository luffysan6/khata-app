---
type: decision
id: ADR-0005
date: 2026-11-27
status: accepted
tags:
  - adr
  - phase-8
  - fts5
  - tags
  - insights
  - modularity
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-fix-tags-parser-circular-startup]]"
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
affected_modules:
  - "[[modules/core]]"
  - "[[modules/tags]]"
  - "[[modules/transactions]]"
  - "[[modules/parser]]"
  - "[[modules/export]]"
  - "[[modules/insights]]"
---

# ADR-0005: Phase 8 Standalone FTS5 Index, Modular `BackupTableContributor` & `#Tag` Extraction

> Back to [[Home]] · Recorded in [[sessions/2026-11-27-phase-8-implementation]]

## Status
`accepted`

## Context
Implementing [[features/phase-8-search-tags-and-insights|Phase 8]] introduced full-text search across notes/categories/accounts, modular `#tags` + reimbursable tracking, and deterministic insights while obeying [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries|ADR-0003]] module boundaries:
1. Drizzle Kit cannot natively declare SQLite `FTS5` virtual tables and triggers, and raw user punctuation (`@`, `-`, `"`) can break unescaped FTS5 `MATCH` queries.
2. Adding `tags` and `transaction_tags` tables must not force [[modules/export|export]] to import `tags` internals, nor force `transactions` to import UI components from `tags`.
3. Adding `#tag` detection to [[modules/parser|parser]] must preserve the spec rule that user note text is never lost.

## Decision
1. **Standalone `transactions_fts` Virtual Table + Trigger Sync + `LIKE` Fallback**:
   - Store `tx_id UNINDEXED, note, category_name, account_name` in `transactions_fts` managed idempotently via `ensureTransactionsFts()` in `src/core/db/fts.ts` with SQLite `AFTER INSERT/UPDATE/DELETE` triggers across `transactions`, `accounts`, and `categories`.
   - Normalize user input via `buildFtsMatchQuery()` (`"token"* AND ...`), and fall back to SQL `LOWER(...) LIKE` if FTS5 is unavailable in a given environment.
2. **Modular Table Ownership & `ModuleManifest.backupTables` Extension Point**:
   - Split core tables into `src/core/db/base-tables.ts` so `src/modules/tags/db.ts` defines `tags` and `transaction_tags` with foreign keys to `transactions.id` while `src/core/db/schema.ts` aggregates all tables for Drizzle migrations (`0003_smiling_songbird.sql`).
   - Added `BackupTableContributor` to `ModuleRegistry` and optional `moduleTables` to `BACKUP_VERSION = 1` in `export`, keeping `tags` backup/validation/restore decoupled from `export`.
3. **Non-Destructive `#Tag` Extraction & Shared `TagSelectSheet`**:
   - `hashtagParserRule` is contributed declaratively via `ModuleManifest.parserRules` (`ParserRuleContributor` on `ModuleRegistry`) instead of calling `registerParserRule()` at module load time, eliminating runtime cycles between `parser`, `transactions`, and `tags` while `attachHashtagsFromNote` auto-links `#tags` without stripping `#tag` text from `note`.
   - Placed `TagSelectSheet` in `src/core/ui/` so `TransactionDetailScreen` edits tags via `@/modules/tags` data functions with zero cross-module UI imports.

## Consequences
- JSON backups remain backward-compatible with v1 backups lacking `moduleTables` while automatically backing up and validating modular tables when present.
- `tags` and `insights` modules live cleanly under `src/modules/` without adding coupling to `export` internals or breaking the module DAG.

## Affected Modules & Files
- [[modules/core]]: `src/core/db/base-tables.ts`, `src/core/db/fts.ts`, `src/core/db/client.ts`, `src/core/db/schema.ts`, `src/core/registry.ts`, `src/core/event-bus.ts`, `src/core/ui/TagSelectSheet.tsx`
- [[modules/tags]]: `src/modules/tags/*`
- [[modules/transactions]]: `src/modules/transactions/repo.ts`, `service.ts`, `schema.ts`, `ui/SearchScreen.tsx`, `ui/NeedsReviewTriageScreen.tsx`, `ui/LedgerScreen.tsx`, `ui/TransactionDetailScreen.tsx`
- [[modules/export]]: `src/modules/export/schema.ts`, `serializer.ts`, `repo.ts`, `service.ts`
- [[modules/insights]]: `src/modules/insights/*`
- [[modules/parser]]: `src/modules/parser/types.ts`, `pipeline.ts`
