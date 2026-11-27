# Project Instructions

> Canonical auto-loaded Antigravity rules live in [`AGENTS.md`](./AGENTS.md). Keep this file aligned with `AGENTS.md` so any tool reading either filename follows the same instructions.

## Source of Truth

Before planning, scaffolding, or implementing any feature, read:
- `docs/expense-tracker-spec.yaml` (core principles, v1 data model, capture targets)
- `docs/feature-roadmap.md` (Phases 7–10 feature roadmap)
- `docs/architecture-scalability-guide.md` (modularity, SQLite scaling, UI decomposition, test harness)
- `.agent-logs/Home.md` (prior sessions, ADRs, and module notes)

Treat principles, data conventions, module boundaries, and acceptance criteria as binding.

## UI & Design

Before building or editing any screen or component, read `.agents/.skills/no-slop-ui/SKILL.md`
and follow its token rules, hard bans, and post-build audit checklist.

## Workflow & Scalability

- Work strictly one phase/slice at a time (`docs/expense-tracker-spec.yaml`, `docs/feature-roadmap.md`).
- Never violate module boundaries: modules import from `@/core` or another module's `index.ts` only; never import UI or internals across feature modules.
- Aggregate in SQL (never pull full transaction histories into JS), add partial indexes (`WHERE deleted_at IS NULL`), and keep screen files concise (`<= 250–300` lines) via `ui/components/`, `ui/sheets/`, and `hooks/`.

## Mandatory `.agent-logs/` Recording

After any change to code, configuration, schemas, rules, or docs:
- Record updates, file-by-file changes, verification results, and Architecture Decision Records (ADRs) as Markdown files inside `.agent-logs/` using Obsidian `[[wikilinks]]` and templates in `.agent-logs/_templates/`.
- Update `.agent-logs/Home.md` and affected `.agent-logs/modules/*` / `.agent-logs/features/*` notes so every note is linked in the knowledge graph. See [`AGENTS.md`](./AGENTS.md) Section 5 for details.
