---
type: module
module: insights
status: active
tags:
  - module
  - insights
  - analytics
related:
  - "[[Home]]"
  - "[[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]"
  - "[[decisions/ADR-0006-phase9-splits-importer-currency]]"
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `insights`

> Back to [[Home]]

## Purpose
Provides deterministic, SQL-computed spending insights (zero AI, zero chart bloat): Month-over-Month category spend deltas (split-aware across `transaction_splits`), safe daily budget pace, recurring vs discretionary expense split, top expense notes, and a 6-month cashflow ledger table with optional `#reimbursable` tag exclusion.

## Key Files
- `src/modules/insights/{calculations,repo,service,manifest,index}.ts`
- `src/modules/insights/ui/InsightsScreen.tsx` (210 lines), `components/{CategoryComparisonSection,InsightsBreakdownSections}.tsx`, `src/app/insights.tsx`

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]], [[decisions/ADR-0006-phase9-splits-importer-currency]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-27-phase-9-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]
