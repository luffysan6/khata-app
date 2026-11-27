---
type: module
module: tags
status: active
tags:
  - module
  - tags
  - reimbursable
related:
  - "[[Home]]"
  - "[[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]"
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-fix-tags-parser-circular-startup]]"
---

# Module: `tags`

> Back to [[Home]]

## Purpose
Owns user `#tags` and `reimbursable` flags (`tags` and `transaction_tags` tables), contributes `hashtagParserRule` declaratively via `ModuleManifest.parserRules` (zero runtime dependency on `parser`), auto-links hashtags from created/updated transaction notes, and contributes `tagsBackupContributors` to JSON backups.

## Key Files
- `src/modules/tags/db.ts` (`tags`, `transactionTags` Drizzle tables)
- `src/modules/tags/parser-rule.ts` (`hashtagParserRule`, `extractHashtagsFromText`, `normalizeTagName`)
- `src/modules/tags/schema.ts` (Zod schemas & backup validation helpers)
- `src/modules/tags/repo.ts` (SQL tag summaries, batch transaction-tag lookups, link updates)
- `src/modules/tags/service.ts` & `manifest.ts`
- `src/modules/tags/ui/TagsScreen.tsx` & `src/app/tags.tsx`

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]]
- Features: [[features/phase-8-search-tags-and-insights]]
- Sessions: [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-27-fix-tags-parser-circular-startup]]
