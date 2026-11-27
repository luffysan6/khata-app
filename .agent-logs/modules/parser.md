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
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[features/phase-9-splits-importer-and-currency]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-fix-tags-parser-circular-startup]]"
  - "[[sessions/2026-11-27-phase-9-implementation]]"
---

# Module: `parser`

> Back to [[Home]]

## Purpose
Deterministic, pluggable 6-rule quick-entry parser pipeline (`amountRule`, `explicitSignRule`, `accountTagRule`, `intentKeywordRule`, `categoryKeywordRule`, `defaultsRule`) supporting configured currency symbols/decimals (`ParseContext.currency`), `loadParserContext()` for batch imports, keyword hit-count learning on `transaction.created` / `transaction.updated`, and `RulesScreen` editor.

## Key Files
- `src/modules/parser/index.ts`
- `src/modules/parser/manifest.ts`
- `src/modules/parser/pipeline.ts` (`runParserPipeline`, `registerParserRule`, reads `moduleRegistry.getParserRuleContributors()`)
- `src/modules/parser/rules.ts` (`parseAmountTokenToMinor`, `amountRule`, etc.)
- `src/modules/parser/repo.ts`
- `src/modules/parser/service.ts` (`loadParserContext`, `parseQuickEntry`)
- `src/modules/parser/types.ts`
- `src/modules/parser/ui/RulesScreen.tsx` (484 lines)

## Known Scalability & Quality Notes
- Integrated `hashtagParserRule` from [[modules/tags|tags]] declaratively via `ModuleManifest.parserRules` / `moduleRegistry.getParserRuleContributors()` (eliminating the `tags -> parser` runtime cycle and startup crash).
- Generalized `amountRule` and added `loadParserContext()` in Phase 9 so [[modules/importer|importer]] classifies batches in memory with zero per-row SQLite reads while batch inserts emit coalesced `transactions.bulkChanged`.
- `RulesScreen.tsx` (484 lines) can be split into section components/sheets.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]], [[decisions/ADR-0006-phase9-splits-importer-currency]]
- Features: [[features/phase-8-search-tags-and-insights]], [[features/phase-9-splits-importer-and-currency]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-27-fix-tags-parser-circular-startup]], [[sessions/2026-11-27-phase-9-implementation]]
