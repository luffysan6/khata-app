---
type: feature
phase: phase-8
status: completed
tags:
  - feature
  - phase-8
  - search
  - insights
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
---

# Feature Track: Phase 8 — Search, Batch Triage, `#Tags` & Deterministic Insights

> Back to [[Home]] · Full spec: [feature-roadmap.md](../../docs/feature-roadmap.md)

## Goal & Principles Check
Keep review workflows fast at multi-year transaction scale using SQLite FTS5, single-tap triage, deterministic `#tags`, and `no-slop-ui` tabular insights (zero AI, zero chart bloat).

## Planned Deliverables
- [x] **8.1 FTS5 Full-Text Search & Multi-Facet Filter**: Standalone `transactions_fts` virtual table + triggers (`src/core/db/fts.ts`) + `SearchScreen` (`/search`) with date/type/account/category/tag/source/amount/attachment/needsReview/reimbursable facets and paginated results.
- [x] **8.2 Needs-Review Batch Triage**: `NeedsReviewTriageScreen` (`/triage`) with one-tap category chips that clear `needsReview`, teach `keyword_rules`, and support `UndoBanner`.
- [x] **8.3 `#Tags` & Reimbursable Tracking**: Self-contained [[modules/tags|tags]] module (`0003_smiling_songbird.sql`), `hashtagParserRule`, `TagSelectSheet`, `TagsScreen` (`/tags`), and exclude-reimbursable filtering.
- [x] **8.4 Deterministic Spending Insights**: New [[modules/insights|insights]] module (`/insights`) with SQL MoM category deltas, daily safe spend pace, recurring vs discretionary split, top notes, and 6-month cashflow table.

## Affected Modules
- [[modules/core]] · [[modules/transactions]] · [[modules/tags]] · [[modules/insights]] · [[modules/parser]] · [[modules/export]]

## Linked Decisions & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-8-implementation]]
