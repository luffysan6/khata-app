---
type: module
module: categories
status: active
tags:
  - module
  - categories
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
---

# Module: `categories`

> Back to [[Home]]

## Purpose
Manages expense and income categories (name, muted hue dot color, icon, sort order, archive state) and provides most-used-first sorting (`listCategoriesMostUsedFirst`) for Capture.

## Key Files
- `src/modules/categories/index.ts`
- `src/modules/categories/manifest.ts`
- `src/modules/categories/repo.ts`
- `src/modules/categories/service.ts`
- `src/modules/categories/schema.ts`
- `src/modules/categories/ui/CategoriesScreen.tsx` (386+ lines)

## Known Scalability & Quality Notes
- `listCategoriesMostUsedFirst()` aggregates usage counts across all transaction history on every Capture context load; fine short-term with a partial index on `(category_id) WHERE deleted_at IS NULL`, or can use a recent 90-day window as history grows.
- `CategoriesScreen.tsx` can extract its add/edit modal into `ui/sheets/`.

## Linked Decisions, Features & Sessions
- Decisions: [[decisions/ADR-0003-sql-aggregation-and-modular-boundaries]]
- Sessions: [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]
