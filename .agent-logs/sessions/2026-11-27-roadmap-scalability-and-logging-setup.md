---
type: session
date: 2026-11-27
status: completed
tags:
  - session
  - roadmap
  - architecture
  - rules
  - agent-logs
related:
  - "[[Home]]"
  - "[[decisions/ADR-0001-agent-logs-obsidian-knowledge-graph]]"
  - "[[decisions/ADR-0002-canonical-agents-md-and-skill-discovery]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[features/phase-7-reliability-and-undo]]"
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
files_changed:
  - docs/feature-roadmap.md
  - docs/architecture-scalability-guide.md
  - AGENTS.md
  - Agent.md
  - .agents/skills.json
  - .agent-logs/Home.md
  - .agent-logs/_templates/session-template.md
  - .agent-logs/_templates/decision-template.md
  - .agent-logs/_templates/module-template.md
  - .agent-logs/_templates/feature-template.md
  - .agent-logs/decisions/ADR-0001-agent-logs-obsidian-knowledge-graph.md
  - .agent-logs/decisions/ADR-0002-canonical-agents-md-and-skill-discovery.md
  - .agent-logs/decisions/ADR-0003-sql-aggregation-and-modular-boundaries.md
  - .agent-logs/modules/core.md
  - .agent-logs/modules/accounts.md
  - .agent-logs/modules/transactions.md
  - .agent-logs/modules/capture.md
  - .agent-logs/modules/budgets.md
  - .agent-logs/modules/parser.md
  - .agent-logs/modules/notification.md
  - .agent-logs/modules/recurring.md
  - .agent-logs/modules/export.md
  - .agent-logs/modules/categories.md
  - .agent-logs/modules/settings.md
  - .agent-logs/features/phase-7-reliability-and-undo.md
  - .agent-logs/features/phase-8-search-tags-and-insights.md
  - .agent-logs/features/phase-9-splits-importer-and-currency.md
  - .agent-logs/sessions/2026-11-27-roadmap-scalability-and-logging-setup.md
---

# Session: Feature Roadmap, Scalability Guide & `.agent-logs/` Setup

> Back to [[Home]]

## Context & Goal
The v0.1.0 baseline (Phases 1–6 of [expense-tracker-spec.yaml](../../docs/expense-tracker-spec.yaml)) is implemented across `src/core/` and 10 modules in `src/modules/`. The goal of this session was to:
1. Audit the actual codebase to spot structural, scalability, and UX gaps.
2. Author a phased post-v1 feature plan aligned with the app's sub-3s capture, local-first, deterministic, `no-slop-ui` principles.
3. Write clear workspace instructions for better implementation quality and long-term scalability.
4. Establish a mandatory `.agent-logs/` rule using Obsidian wikilinks and bootstrap the vault with this session's full audit and decisions.

## Summary of Updates
- Audited `src/core/`, `src/app/`, all 10 `src/modules/*` folders, Drizzle migrations, `plugins/withBootNotificationReceiver.js`, `Agent.md`, and `.agents/.skills/no-slop-ui/SKILL.md`.
- Created [feature-roadmap.md](../../docs/feature-roadmap.md) covering Phases 7–10 (Undo & Trash, true budget rollover math, portable attachment paths & FK-safe backups, notification background hardening, FTS5 search, needs-review batch triage, `#tags`, deterministic insights, itemized splits, local statement importer, configurable currency).
- Created [architecture-scalability-guide.md](../../docs/architecture-scalability-guide.md) detailing exact refactors for SQL-side aggregations, composite partial indexes, `ModuleManifest` decoupling, screen decomposition (`<= 250–300` lines), error reporting, and a real SQLite Vitest harness.
- Created canonical `AGENTS.md` (and synced `Agent.md` + `.agents/skills.json`) enforcing the architecture/scalability standards and the mandatory Obsidian-linked `.agent-logs/` recording rule.
- Initialized `.agent-logs/` with [[Home]], templates, 3 ADRs, 11 module baseline notes, 3 feature track notes, and this session log.

## Decisions Made
- [[decisions/ADR-0001-agent-logs-obsidian-knowledge-graph|ADR-0001: Obsidian-Linked .agent-logs Knowledge Graph]]
- [[decisions/ADR-0002-canonical-agents-md-and-skill-discovery|ADR-0002: Canonical AGENTS.md Rule File & Skill Discovery Fix]]
- [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries|ADR-0003: SQL-Side Aggregation, Modular Schema Ownership & Screen Decomposition]]

## Modules & Features Audited / Linked
- Modules: [[modules/core]], [[modules/accounts]], [[modules/transactions]], [[modules/capture]], [[modules/budgets]], [[modules/parser]], [[modules/notification]], [[modules/recurring]], [[modules/export]], [[modules/categories]], [[modules/settings]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]

## File-by-File Changes

| File | Action | Summary of Change & Reason |
| :--- | :--- | :--- |
| `docs/feature-roadmap.md` | created | Planned post-v1 feature roadmap (Phases 7–10) with prioritization matrix, data impacts, and capture-speed safeguards. |
| `docs/architecture-scalability-guide.md` | created | Documented codebase audit findings and step-by-step architectural, SQLite indexing/aggregation, UI splitting, and test-harness instructions. |
| `AGENTS.md` | created | Canonical Antigravity auto-discovered workspace rule file encoding source-of-truth links, `no-slop-ui` design rules, scalability constraints, verification checks, and the `.agent-logs/` rule. |
| `Agent.md` | modified | Synced with `AGENTS.md`, fixed skill path reference to `.agents/.skills/no-slop-ui/SKILL.md`, and added `.agent-logs/` requirement. |
| `.agents/skills.json` | created | Registered `.agents/.skills` so Antigravity discovers `no-slop-ui` without moving existing files. |
| `.agent-logs/Home.md` | created | Central Obsidian MOC connecting sessions, ADRs, modules, features, and templates. |
| `.agent-logs/_templates/*` | created | Added Markdown templates (`session-template.md`, `decision-template.md`, `module-template.md`, `feature-template.md`). |
| `.agent-logs/decisions/ADR-0001..0003` | created | Recorded formal decisions for `.agent-logs/` vault design, `AGENTS.md` + skill discovery, and SQL/modular scalability targets. |
| `.agent-logs/modules/*.md` | created | Created baseline knowledge notes capturing current files, responsibilities, and known technical debt across all 11 areas (`core` + 10 modules). |
| `.agent-logs/features/phase-7..9*.md` | created | Created linked Obsidian feature notes for Phases 7, 8, and 9. |
| `.agent-logs/sessions/2026-11-27-roadmap-scalability-and-logging-setup.md` | created | Recorded this session's full audit, updates, decisions, and verification output. |

## Verification
- Pre-edit baseline check (`npm.cmd run typecheck`): `tsc --noEmit` exited with code `0` (0 TypeScript errors).
- Pre-edit baseline check (`npm.cmd test`): `vitest run` failed at startup due to sandbox write restriction on `node_modules\.vite-temp` (`EPERM: operation not permitted, open '...\.vite-temp\vitest.config.mts.timestamp-...'`). No application source code (`src/`) was modified in this session.
- Post-edit verification: Verified all created files, wikilink targets across `.agent-logs/`, and `AGENTS.md` size limits (`< 24 KB`).

## Follow-ups & Open Risks
- Begin implementation with [[features/phase-7-reliability-and-undo|Phase 7]] alongside Step 1 & Step 2 of [architecture-scalability-guide.md](../../docs/architecture-scalability-guide.md) (SQL-side aggregations + partial indexes + real SQLite Vitest harness).
- Confirm `vitest` execution outside sandbox or via writable cache dir when starting code changes.
- Test `withBootNotificationReceiver.js` and inline notification persistence (`scheduleFeedbackRestore` behavior) on physical Moto G54 Android 14 hardware.
