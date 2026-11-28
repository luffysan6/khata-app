---
type: moc
date: 2026-11-28
status: active
tags:
  - moc
  - agent-logs
  - expense-tracker
---

# Agent Logs — Knowledge Graph Home

> Central Obsidian Map of Content (MOC) for **`Khata`** (`khata`, formerly `working-title-ledger`).
> Every session log, architectural decision (ADR), module map, and feature plan connects here so no note is orphaned and future contributors have full project memory.

## Project Specs & Rules
- Workspace rules: [AGENTS.md](../AGENTS.md) (mirrored in [Agent.md](../Agent.md))
- v1 Spec: [expense-tracker-spec.yaml](../docs/expense-tracker-spec.yaml)
- Post-v1 Feature Plan: [feature-roadmap.md](../docs/feature-roadmap.md)
- Architecture & Scalability Guide: [architecture-scalability-guide.md](../docs/architecture-scalability-guide.md)
- Design Skill: [no-slop-ui SKILL.md](../.agents/.skills/no-slop-ui/SKILL.md)

---

## Recent Sessions
- [[sessions/2026-11-28-02-branding-khata-name-and-icon|2026-11-28 (02): Rename App to Khata & Generate Braun-Inspired Minimalist Icon Suite]]
- [[sessions/2026-11-28-phase7-followups-and-scalability-completion|2026-11-28: Phase 7 Follow-ups & Scalability Guide Completion]]
- [[sessions/2026-11-27-minimal-design-redesign|2026-11-27: Minimal Design System Redesign & Multi-Branch Git Tracking]]
- [[sessions/2026-11-27-register-awesome-design-skills|2026-11-27: Register Awesome Design Skills in .agents/skills.json]]
- [[sessions/2026-11-27-phase-9-implementation|2026-11-27: Phase 9 Implementation (Itemized Splits, Local Importer & Configurable Currency)]]
- [[sessions/2026-11-27-fix-tags-parser-circular-startup|2026-11-27: Fix Tags/Parser Startup Cycle via ModuleManifest.parserRules]]
- [[sessions/2026-11-27-phase-8-implementation|2026-11-27: Phase 8 Implementation (FTS5 Search, Batch Triage, #Tags & Insights)]]
- [[sessions/2026-11-27-phase-7-implementation|2026-11-27: Phase 7 Implementation (SQL Scaling, Undo/Trash, Rollover, Backups & Hardening)]]
- [[sessions/2026-11-27-roadmap-scalability-and-logging-setup|2026-11-27: Feature Roadmap, Scalability Guide & Agent Logs Setup]]

---

## Architecture Decision Records (ADRs)
- [[decisions/ADR-0001-agent-logs-obsidian-knowledge-graph|ADR-0001: Obsidian-Linked .agent-logs Knowledge Graph]] — `accepted`
- [[decisions/ADR-0002-canonical-agents-md-and-skill-discovery|ADR-0002: Canonical AGENTS.md Rule File & Skill Discovery]] — `accepted`
- [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries|ADR-0003: SQL-Side Aggregation, Modular Schema Ownership & Screen Decomposition]] — `accepted`
- [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore|ADR-0004: Phase 7 Budget Rollover Policy, Portable Attachment Keys & Native Feedback Restore]] — `accepted`
- [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors|ADR-0005: Phase 8 Standalone FTS5 Index, Modular BackupTableContributor & #Tag Extraction]] — `accepted`
- [[decisions/ADR-0006-phase9-splits-importer-currency|ADR-0006: Phase 9 Itemized Splits Attribution, Local Statement Importer & Currency Abstraction]] — `accepted`
- [[decisions/ADR-0007-minimal-design-system|ADR-0007: Minimal Editorial Design System & Warm-Stone / Obsidian Tokens]] — `accepted`
- [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup|ADR-0008: Real node:sqlite Test Harness, Manifest Decoupling, Sync Transaction Invariant & Portable ZIP Backups]] — `accepted`

---

## Feature Tracks
- [[features/phase-7-reliability-and-undo|Phase 7: Reliability, Undo Toast, Rollover Math & Portable Backups]] — `completed`
- [[features/phase-8-search-tags-and-insights|Phase 8: FTS5 Search, Needs-Review Triage, #Tags & Deterministic Insights]] — `completed`
- [[features/phase-9-splits-importer-and-currency|Phase 9: Itemized Splits, Local Importer & Configurable Currency]] — `completed`

---

## Module Knowledge Map
- [[modules/core|core]] — DB client, shared `baseColumns` & schema aggregation, FTS5 index (`fts.ts`), `CurrencyConfig` & `useCurrencyConfig`, diagnostics, undo store, `ModuleRegistry` UI/lifecycle/seed hooks, `node:sqlite` test harness + architecture guardrails, shared UI primitives
- [[modules/capture|capture]] — Sub-3s capture screen (`<=215` lines), type-aware default account, `useCaptureController`, `capture.top` slot, quick actions, warm-reset flow
- [[modules/transactions|transactions]] — Decomposed Ledger/Search/Triage/Detail/Trash screens, controller hooks, `ledger.top` slot, SQL JOIN/GROUP BY queries, itemized splits
- [[modules/splits|splits]] — Itemized `transaction_splits` schema (`0004_chunky_switch.sql`), sync transaction save, sum invariant validation, backup contributor
- [[modules/importer|importer]] — Offline CSV & pasted bank/UPI SMS importer (`/import`), `useImporterController`, ±24h dedup preview, coalesced batch insert
- [[modules/tags|tags]] — `#Tags` & reimbursable tracking (`tags` + `transaction_tags`), declarative `#tag` parser rule, backup contributors, decomposed Tags UI (`/tags`)
- [[modules/insights|insights]] — Deterministic SQL spending insights (MoM trends, daily pace, recurring split, top notes, 6m cashflow) with extracted breakdown sections
- [[modules/accounts|accounts]] — Account CRUD, transfers, module-owned `db.ts`, SQL-aggregated account balances, decomposed row/sheet UI
- [[modules/categories|categories]] — Expense/income categories, module-owned `db.ts`, manifest seed hook, usage-frequency ordering, decomposed row/sheet UI
- [[modules/budgets|budgets]] — Monthly category limits, module-owned `db.ts`, bounded 12-month rollover carry-over, `useBudgetsController`, decomposed row/sheet UI
- [[modules/parser|parser]] — Deterministic quick-entry pipeline + pluggable `#tag` rule, module-owned `db.ts`, decomposed `RulesScreen`
- [[modules/notification|notification]] — Ongoing silent notification, inline reply, `capture.top` banner contributor, manifest lifecycle/event wiring, native 3s restore
- [[modules/recurring|recurring]] — Weekly/monthly/yearly rules, module-owned `db.ts`, auto-post catch-up, reminders, `useRecurringController` & decomposed UI
- [[modules/export|export]] — CSV export, pure-TS ZIP & JSON backup/restore (including receipt binaries), dry-run sheet, `BackupReminderBanner` (`ledger.top`), orphaned attachment cleanup
- [[modules/settings|settings]] — Typed SQLite settings (`db.ts`), biometric/PIN `AppLockGate`, currency formatting, `useMoreController` & decomposed `MoreScreen`

---

## Templates
- [[_templates/session-template|Session Log Template]]
- [[_templates/decision-template|Decision Record (ADR) Template]]
- [[_templates/module-template|Module Knowledge Note Template]]
- [[_templates/feature-template|Feature Plan Note Template]]
