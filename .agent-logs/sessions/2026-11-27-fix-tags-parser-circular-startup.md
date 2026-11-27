---
type: session
date: 2026-11-27
status: completed
tags:
  - session
  - bugfix
  - startup
  - modularity
  - tags
  - parser
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]"
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[modules/core]]"
  - "[[modules/tags]]"
  - "[[modules/parser]]"
files_changed:
  - src/core/registry.ts
  - src/modules/parser/pipeline.ts
  - src/modules/tags/manifest.ts
  - src/modules/tags/service.ts
  - src/modules/tags/index.ts
  - src/core/__tests__/phase8.test.ts
---

# Session: Fix Tags/Parser Startup Cycle via `ModuleManifest.parserRules`

> Back to [[Home]] · Follows [[sessions/2026-11-27-phase-8-implementation]]

## Context & Goal
- App startup failed in Metro with `[runtime not ready]: TypeError: Cannot read property 'registerParserRule' of undefined` inside `ensureTagsParserRuleRegistered` (`src/modules/tags/manifest.ts`).
- Trace of the crash:
  1. `index.ts` imports `./src/modules/notification/background`, which imports `notification/service.ts` -> `@/modules/parser` (`src/modules/parser/index.ts`).
  2. Line 1 of `src/modules/parser/index.ts` re-exports `parserModuleManifest` (`./manifest` -> `./service`), which imports `getLastUsedAccountId` from `@/modules/transactions` BEFORE line 2 (`export { registerParserRule, runParserPipeline } from './pipeline'`) executes.
  3. `@/modules/transactions` exports `LedgerScreen`, which imports `@/modules/tags`, whose `tags/manifest.ts` executed `ensureTagsParserRuleRegistered()` synchronously at module evaluation time and read Babel's hoisted `registerParserRule` getter while `parser/index.ts` was still paused on line 1 (`_pipeline` still `undefined`).

## Summary of Updates
- Added `ParserRuleContributor`, `ModuleManifest.parserRules`, and `ModuleRegistry.getParserRuleContributors()` to `src/core/registry.ts`, matching the existing declarative contributor pattern (`backupTables`, `notificationSummaryContributor`).
- Updated `runParserPipeline()` in `src/modules/parser/pipeline.ts` to merge rules from `moduleRegistry.getParserRuleContributors()` (`@/core/registry`) with any imperative `extraRules` before `defaultsRule`.
- Removed the synchronous top-level `ensureTagsParserRuleRegistered()` call from `src/modules/tags/manifest.ts`, removed `ensureTagsParserRuleRegistered` and the `@/modules/parser` runtime import from `src/modules/tags/service.ts` and `src/modules/tags/index.ts`, and declared `parserRules: [hashtagParserRule]` directly on `tagsModuleManifest`.
- Added a regression unit test in `src/core/__tests__/phase8.test.ts` verifying `ModuleRegistry` `parserRules` contribution into `runParserPipeline`.

## Decisions Made
- Updated [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors|ADR-0005]] to document declarative `ModuleManifest.parserRules` extension instead of imperative top-level `registerParserRule()` side effects.

## Modules & Features Touched
- Modules: [[modules/core]], [[modules/tags]], [[modules/parser]]
- Features: [[features/phase-8-search-tags-and-insights]]

## File-by-File Changes

| File | Action | Summary of Change & Reason |
| :--- | :--- | :--- |
| `src/core/registry.ts` | modified | Added `ParserRuleContributor`, `ModuleManifest.parserRules`, and `ModuleRegistry.getParserRuleContributors()` so modules contribute parser rules without circular imports |
| `src/modules/parser/pipeline.ts` | modified | Merged `moduleRegistry.getParserRuleContributors()` into `runParserPipeline()` before `defaultsRule` |
| `src/modules/tags/manifest.ts` | modified | Replaced top-level `ensureTagsParserRuleRegistered()` call with declarative `parserRules: [hashtagParserRule]` |
| `src/modules/tags/service.ts` | modified | Removed runtime `@/modules/parser` import and `ensureTagsParserRuleRegistered()` helper |
| `src/modules/tags/index.ts` | modified | Removed `ensureTagsParserRuleRegistered` barrel export |
| `src/core/__tests__/phase8.test.ts` | modified | Added test verifying `runParserPipeline()` executes `ModuleRegistry`-contributed `parserRules` |

## Verification
- `npm.cmd run typecheck` (`tsc --noEmit`): passed (`0` errors, exit `0`).
- `npm.cmd test` (`vitest run`, run outside sandbox due to Windows `EPERM` on `node_modules/.vite-temp`): `Test Files 8 passed (8)`, `Tests 45 passed (45)`.
- Module DAG static runtime import check (`check-dag.mjs`): `Module runtime cycles: NONE`.
- `npx.cmd expo export --platform android --no-bytecode` (outside sandbox): bundled `index.ts` (`2513 modules`, `47610ms`), exit `0`.

## Follow-ups & Open Risks
- Reload on Android / Moto G54 hardware (`npx expo start --clear`) to verify runtime launch and quick-entry `#hashtag` parsing (`250 lunch #work`).
