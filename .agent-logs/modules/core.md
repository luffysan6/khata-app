---
type: module
module: core
status: active
tags:
  - module
  - core
  - database
related:
  - "[[Home]]"
  - "[[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]"
  - "[[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]]"
  - "[[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]"
  - "[[decisions/ADR-0006-phase9-splits-importer-currency]]"
  - "[[decisions/ADR-0007-minimal-design-system]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-fix-tags-parser-circular-startup]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
  - "[[sessions/2026-11-27-minimal-design-redesign]]"
---

# Module: `core`

> Back to [[Home]]

## Purpose
Shared infrastructure for the entire app: SQLite/Drizzle DB client & migrations, schema aggregation (`tags`, `splits`), integer minor-unit `CurrencyConfig` & grouping math, date helpers, typed `EventBus`, `ModuleRegistry`, local diagnostics, transient undo store, Light/Dark theme tokens, portable attachments, warm-reset suppression, and reusable UI primitives (`SheetHeader`, `SplitEditorSheet`, `TagSelectSheet`).

## Key Files
- `src/core/db/client.ts` (`initializeDatabase`, `refreshSearchIndex`, WAL + foreign keys)
- `src/core/db/base-tables.ts` & `src/core/db/schema.ts` (aggregates core + `src/modules/tags/db.ts` + `src/modules/splits/db.ts`)
- `src/core/db/fts.ts` (`ensureTransactionsFts`, `buildFtsMatchQuery`, `rebuildTransactionsFts`)
- `src/core/db/seed.ts` (`seedIfEmpty`)
- `src/core/registry.ts` (`ModuleRegistry`, `ModuleManifest`, `BackupTableContributor`, `ParserRuleContributor`)
- `src/core/event-bus.ts` (`EventBus`, `AppEventMap`)
- `src/core/diagnostics.ts` (`recordDiagnostic`, local 50-entry error ring buffer)
- `src/core/undo-store.ts` (`useUndoStore`)
- `src/core/money.ts` & `src/core/currency-store.ts` (`CurrencyConfig`, `formatMoney`, `parseDecimalToMinor`, `parseMoneyInputToMinor`, `useCurrencyConfig`)
- `src/core/dates.ts`, `src/core/theme.ts`, `src/core/attachment-keys.ts`, `src/core/attachments.ts`, `src/core/warm-reset.ts`, `src/core/ulid.ts`
- `src/core/ui/*` (`ScreenHeader`, `SheetHeader`, `UndoBanner`, `SplitEditorSheet`, `TagSelectSheet`, shared sheets, `NumericKeypad`, `SegmentedControl`, `CategoryStrip`)
- `src/core/__tests__/mocks/expo-sqlite.ts`

## Known Scalability & Quality Notes
- Extended modular schema ownership (`modules/splits/db.ts`), generalized currency/grouping (`CurrencyConfig`), and extracted `SheetHeader` + `SplitEditorSheet` in Phase 9.
- Adopted minimal warm-stone/obsidian Light & Dark tokens (`ADR-0007`), `border.strong`, `rippleOnAccent`, `sectionTitle`, `keypadDigit`, `metaMedium`, unified `ScreenHeader` (`titleSlot`) and `SheetHeader`, and WCAG 2.2 AA contrast tests (`src/core/__tests__/core.test.ts`).
- `ModuleManifest` still lacks UI banner slots, `seed` hooks, and throttled `onForegroundResume` lifecycle hooks (forcing `src/app/_layout.tsx` and `src/app/(tabs)/_layout.tsx` to hardcode module wiring).
- `src/core/__tests__/mocks/expo-sqlite.ts` is still a 5-line stub; real SQLite integration tests remain a follow-up.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0001-agent-logs-obsidian-knowledge-graph]], [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]], [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]], [[decisions/ADR-0006-phase9-splits-importer-currency]], [[decisions/ADR-0007-minimal-design-system]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-27-fix-tags-parser-circular-startup]], [[sessions/2026-11-27-phase-9-implementation]], [[sessions/2026-11-27-minimal-design-redesign]]
