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
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-7-implementation]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-fix-tags-parser-circular-startup]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
  - "[[sessions/2026-11-27-minimal-design-redesign]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `core`

> Back to [[Home]]

## Purpose
Shared infrastructure for the entire app: SQLite/Drizzle DB client & migrations, shared `baseColumns` (`base-tables.ts`) & pure module schema aggregation (`schema.ts`), FTS5 index (`fts.ts`), integer minor-unit `CurrencyConfig` & grouping math, date helpers, typed `EventBus`, extensible `ModuleRegistry` (tabs, settings sections, banner slots, quick actions, parser rules, backup contributors, lifecycle & seed hooks), local diagnostics, undo store, Light/Dark theme tokens, portable attachment bytes/keys, platform helpers, and reusable UI primitives.

## Key Files
- `src/core/db/client.ts` (`initializeDatabase`, `refreshSearchIndex`, `resetDatabaseClientForTests`, WAL + foreign keys)
- `src/core/db/base-tables.ts` (`baseColumns`) & `src/core/db/schema.ts` (aggregates all module `db.ts` tables)
- `src/core/db/fts.ts` & `src/core/db/seed.ts` (runs `moduleRegistry.runSeedContributors()`)
- `src/core/registry.ts` (`ModuleRegistry`, `ModuleManifest`, banner/seed/lifecycle/quickAction hooks, sync transaction safety)
- `src/core/platform.ts`, `src/core/event-bus.ts`, `src/core/diagnostics.ts`, `src/core/undo-store.ts`
- `src/core/money.ts`, `src/core/currency-store.ts`, `src/core/dates.ts`, `src/core/theme.ts`, `src/core/attachment-keys.ts`, `src/core/attachments.ts`, `src/core/warm-reset.ts`, `src/core/ulid.ts`
- `src/core/ui/*` (`RegistryBannerSlot`, `ScreenHeader`, `SheetHeader`, `MonthHeaderTitle`, `FloatingAddButton`, `ColorSwatchGrid`, `ConfirmSheet`, `useStagedAttachment`, `UndoBanner`, `SplitEditorSheet`, `TagSelectSheet`, `PickerSheet`, `DatePickerSheet`, `NumericKeypad`, `SegmentedControl`, `CategoryStrip`)
- `src/core/__tests__/mocks/{expo-sqlite,expo-file-system,...}.ts`, `sqlite-integration.test.ts`, `architecture.test.ts`

## Known Scalability & Quality Notes
- Extended `ModuleManifest` cleanly (`bannerContributors`, `quickActions`, `onAppReady`, `onForegroundResume`, `onNotificationResponse`, `seed`), decoupling `_layout.tsx`, `(tabs)/_layout.tsx`, `CaptureScreen.tsx`, `LedgerScreen.tsx`, and `seed.ts` per [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup|ADR-0008]].
- Replaced the SQLite stub with a real `node:sqlite` (`DatabaseSync`) test harness + Node FS mocks (`vitest.config.mjs`) running Drizzle migrations, FTS5 queries, splits, rollovers, and ZIP+receipt restores in CI.
- Added automated `architecture.test.ts` guardrails verifying DAG boundaries, route isolation, `*Screen.tsx` `<= 300` lines, and static `no-slop-ui` rules.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0001-agent-logs-obsidian-knowledge-graph]], [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0004-phase7-rollover-attachments-and-native-restore]], [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]], [[decisions/ADR-0006-phase9-splits-importer-currency]], [[decisions/ADR-0007-minimal-design-system]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-7-reliability-and-undo]], [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-7-implementation]], [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-27-fix-tags-parser-circular-startup]], [[sessions/2026-11-27-phase-9-implementation]], [[sessions/2026-11-27-minimal-design-redesign]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]], [[sessions/2026-11-28-02-branding-khata-name-and-icon]]
