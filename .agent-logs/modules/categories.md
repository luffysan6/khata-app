---
type: module
module: categories
status: active
tags:
  - module
  - categories
related:
  - "[[Home]]"
  - "[[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-28-phase7-followups-and-scalability-completion]]"
---

# Module: `categories`

> Back to [[Home]]

## Purpose
Manages expense and income categories (name, muted hue dot color, icon, sort order, archive state), provides most-used-first sorting (`listCategoriesMostUsedFirst`), and registers default category seeding (`seedCategoriesIfEmpty`) via `categoriesModuleManifest`.

## Key Files
- `src/modules/categories/{db,index,manifest,repo,service,schema}.ts`
- `src/modules/categories/ui/CategoriesScreen.tsx` (222 lines), `components/CategoryRowItem.tsx`, `sheets/CategoryFormSheet.tsx`

## Known Scalability & Quality Notes
- Moved `categories` Drizzle table definition cleanly into `src/modules/categories/db.ts`.
- Decomposed `CategoriesScreen.tsx` using `CategoryRowItem`, `CategoryFormSheet`, `<ColorSwatchGrid />`, `<FloatingAddButton />`, and `recordDiagnostic` error reporting.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]], [[decisions/ADR-0008-sqlite-test-harness-manifest-slots-and-zip-backup]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]], [[sessions/2026-11-28-phase7-followups-and-scalability-completion]]
