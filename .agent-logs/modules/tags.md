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
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[features/phase-8-search-tags-and-insights]]"
  - "[[sessions/2026-11-27-phase-8-implementation]]"
  - "[[sessions/2026-11-27-fix-tags-parser-circular-startup]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `tags`

> Back to [[Home]]

## Purpose
Owns user `#tags` and `reimbursable` flags (`tags` and `transaction_tags` tables), contributes `hashtagParserRule` declaratively via `ModuleManifest.parserRules` (zero runtime dependency on `parser`), auto-links hashtags from created/updated transaction notes, and contributes `tagsBackupContributors` to backups via synchronous `.run()` transactions.

## Key Files
- `src/modules/tags/{db,parser-rule,schema,repo,service,manifest,index}.ts`
- `src/modules/tags/ui/TagsScreen.tsx` (237 lines), `components/TagSummaryRow.tsx`, `sheets/TagFormSheet.tsx`, `src/app/tags.tsx`

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0005-phase8-fts5-tags-backup-contributors]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Features: [[features/phase-8-search-tags-and-insights]]
- Sessions: [[sessions/2026-11-27-phase-8-implementation]], [[sessions/2026-11-27-fix-tags-parser-circular-startup]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]
