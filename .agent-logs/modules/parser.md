---
type: module
module: parser
status: active
tags:
  - module
  - parser
related:
  - "[[Home]]"
  - "[[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]"
  - "[[decisions/ADR-0006-phase9-splits-importer-currency]]"
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-fix-tags-parser-circular-startup]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `parser`

> Back to [[Home]]

## Purpose
Deterministic, pluggable 6-rule quick-entry parser pipeline (`amountRule`, `explicitSignRule`, `accountTagRule`, `intentKeywordRule`, `categoryKeywordRule`, `defaultsRule`) supporting configured currency symbols/decimals (`ParseContext.currency`), `loadParserContext()` for batch imports, keyword hit-count learning on `transaction.created` / `transaction.updated`, and `RulesScreen` editor.

## Key Files
- `src/modules/parser/{db,index,manifest,pipeline,rules,repo,service,types}.ts`
- `src/modules/parser/ui/RulesScreen.tsx` (214 lines), `components/RuleListRow.tsx`, `sheets/RuleFormSheet.tsx`

## Known Scalability & Quality Notes
- Moved `keywordRules` Drizzle table into `src/modules/parser/db.ts`.
- Integrated `hashtagParserRule` from [[modules/tags|tags]] declaratively via `ModuleManifest.parserRules` / `moduleRegistry.getParserRuleContributors()`, eliminating circular runtime dependencies.
- Decomposed `RulesScreen.tsx` (214 lines) into `RuleListRow` and `RuleFormSheet` using shared `<FloatingAddButton />` and `recordDiagnostic` error reporting.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]], [[decisions/ADR-0006-phase9-splits-importer-currency]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-27-fix-tags-parser-circular-startup]], [[sessions/2026-11-27-phase-9-implementation]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]
