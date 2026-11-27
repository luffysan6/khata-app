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
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
---

# Module: `insights`

> Back to [[Home]]

## Purpose
Provides deterministic, SQL-computed spending insights (zero AI, zero chart bloat): Month-over-Month category spend deltas (split-aware across `transaction_splits`), safe daily budget pace, recurring vs discretionary expense split, top expense notes, and a 6-month cashflow ledger table with optional `#reimbursable` tag exclusion.

## Key Files
- `src/modules/insights/calculations.ts` (`computeMoMDeltaPct`, `computeRemainingMonthDays`, `computeSafeDailyPaceMinor`, `computeSharePct`)
- `src/modules/insights/repo.ts` (SQL conditional-sum & split-aware aggregate queries)
- `src/modules/insights/service.ts` (`getMonthlyInsightsReport`)
- `src/modules/insights/manifest.ts` (`routes: ['/insights']`, `settingsSections`)
- `src/modules/insights/ui/InsightsScreen.tsx` & `src/app/insights.tsx`

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]], [[decisions/ADR-0006-phase9-splits-importer-currency]]
- Features: [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-27-phase-9-implementation]]
