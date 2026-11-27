# Project Rules & Engineering Instructions

> Active workspace rules for `working-title-ledger` (`Ledger`). Follow every section below alongside the linked reference specs.

## 1. Sources of Truth

Before planning, scaffolding, or implementing any feature or refactor, read:
- `docs/expense-tracker-spec.yaml` — Core principles, data conventions, capture latency targets, and v1 acceptance criteria.
- `docs/feature-roadmap.md` — Phased post-v1 roadmap (Phases 7–10) and feature prioritization.
- `docs/architecture-scalability-guide.md` — Target module structure, SQL scalability, UI decomposition, and test architecture.
- `.agent-logs/Home.md` — Recent sessions, active decisions (ADRs), and module history before touching unfamiliar code.

Core non-negotiables:
- **Sub-3s capture speed beats everything**: never block `/capture` or inline notification capture with heavy work, extra required fields, or sync waits.
- **Local-first & zero AI**: no accounts, no network calls, no analytics, no AI/LLM parsing. All parsing and insights stay deterministic.
- **Integer minor units only**: store and compute money in integer paise/minor units, never floats. IDs are ULIDs; timestamps are UTC epoch ms; soft deletes use `deleted_at`.

---

## 2. UI & Design Rules

Before building or editing any screen or component, read `.agents/.skills/no-slop-ui/SKILL.md` and pass its Step 4 Post-Build Audit Checklist:
- Use only theme tokens from `src/core/theme.ts` (`colors`, `spacing` 4pt grid, `radius` scale, `touch.minTarget`, `typography` with `tabular-nums`). Do not invent ad-hoc hex colors, `fontWeight` overrides, or non-grid spacing/radii.
- Follow all hard bans: zero card bloat, zero pill-everywhere shapes, zero gradients/shadows/glassmorphism, zero emoji icons, zero gratuitous list/entrance animations.
- Minimum `48dp` touch targets with `Pressable` (`android_ripple` + `hitSlop` where needed).
- Support both Light and Dark themes cleanly (WCAG AA contrast).

---

## 3. Architecture & Scalability Rules

### Module Boundaries & Structure
- Work one phase/slice at a time, keeping modules self-contained under `src/modules/<name>/`:
  - `index.ts` (ONLY public cross-module export surface)
  - `manifest.ts` (tabs, routes, settings sections, event handlers, registry contributors)
  - `db.ts` (Drizzle tables owned by the module, aggregated by `src/core/db/schema.ts`)
  - `schema.ts` (Zod schemas & TypeScript domain types)
  - `repo.ts` (pure SQL/Drizzle queries; zero UI imports)
  - `service.ts` (business logic & `EventBus` emissions; zero React/RN imports)
  - `ui/` (`<Name>Screen.tsx` plus `components/` and `sheets/`)
- **Strict DAG imports**:
  - `src/core/*` NEVER imports from `src/modules/*` or `src/app/*`.
  - A module imports ONLY from `@/core` or another module's root `@/modules/<other>` (`index.ts`), NEVER its internal files (`repo.ts`, `ui/*`, etc.).
  - Never import UI components directly from one feature module into another; use `ModuleRegistry` UI slots or `src/core/ui/` primitives.
  - Adding a module must never require editing `export/`, `core/db/seed.ts`, or other modules' internals—use `ModuleManifest` extension hooks and `EventBus`.

### Screen Decomposition & Code Discipline
- Keep screen files concise (target `<= 250–300` lines). Split complex lists, headers, and bottom sheets into `ui/components/` and `ui/sheets/`, and state logic into `hooks/`.
- Reuse shared `core/ui/` primitives (`ScreenHeader`, `SheetHeader`, `BottomSheetModal`, `PickerSheet`, `DatePickerSheet`, `NumericKeypad`, etc.) instead of duplicating markup or validation logic across screens.
- Never silently swallow errors with `.catch(() => undefined)` on persistence or user-initiated loads; surface clear inline state or record local diagnostics.

### SQLite & Background Scalability
- **Aggregate in SQL, never in JS**: compute balances, monthly totals, budget spend, and search filters using SQL `SUM` / `CASE` / `GROUP BY` / `JOIN` / `FTS5` queries—never pull unbounded transaction slices into JS arrays.
- Add partial composite SQLite indexes (`WHERE deleted_at IS NULL`) whenever adding new filter/lookup paths.
- Coalesce/batch `EventBus` refreshes during bulk imports or restores instead of firing N individual transaction events.
- Store managed attachments as relative keys (`attachments/<ULID>.<ext>`) and never delete attachment files during soft-delete (only on permanent purge or replacement).
- In headless background tasks (`src/modules/notification/background.ts`), never rely on long in-memory `setTimeout` callbacks to complete after task return; guard and test on real Android lifecycle assumptions.

---

## 4. Verification Before Done

After editing code, configuration, or schemas:
1. Run `npm.cmd run typecheck` (or `npx tsc --noEmit`) and verify zero errors.
2. Run relevant tests (`npm.cmd test`)—ensure real SQLite behavior (queries, migrations, FKs, restores) is covered when touching `repo.ts` or `db/`.
3. Audit UI edits against `.agents/.skills/no-slop-ui/SKILL.md` Step 4 checklist.
4. Record your session, decisions, and per-file changes in `.agent-logs/` (Section 5).

---

## 5. Mandatory Change, Decision & Update Logging (`.agent-logs/`)

Every agent or contributor making changes to this repository MUST maintain `.agent-logs/` as a structured, **Obsidian-compatible Markdown knowledge graph** so future users and agents have full context on what changed, why decisions were made, and how files connect.

### Rules
1. **Always write Markdown logs inside `.agent-logs/`** (do not gitignore `.agent-logs/`).
2. **Connect the dots with Obsidian `[[wikilinks]]`** and YAML frontmatter properties on every note:
   - Link sessions -> decisions (`[[decisions/ADR-NNNN-...]]`), affected modules (`[[modules/<name>]]`), features (`[[features/<slug>]]`), and prior related sessions (`[[sessions/YYYY-MM-DD-...]]`).
   - Use standard `[[folder/note-name|Readable Label]]` wikilinks so Obsidian Graph View and local Markdown navigation both work cleanly.
   - Include exact repo-relative file paths (`src/modules/...`) in `files_changed` frontmatter and per-file change sections.
3. **What to create or update per non-trivial task**:
   - **Session Log** (`.agent-logs/sessions/YYYY-MM-DD-<short-kebab-slug>.md`, appending `-02`, `-03` if needed on the same day):
     - Context & goal, summary of updates, decisions linked, **exact file-by-file change table/list** (created/modified/deleted + what changed + why), verification commands/results, and next steps.
   - **Decision Record (ADR)** (`.agent-logs/decisions/ADR-NNNN-<short-kebab-slug>.md`) whenever introducing or changing architecture, schema, dependencies, UX contracts, or trade-offs:
     - Status (`accepted` / `proposed` / `superseded`), Context, Options Considered, Decision, Consequences, and Affected Modules/Files.
   - **Module & Feature Notes** (`.agent-logs/modules/<module>.md`, `.agent-logs/features/<feature>.md`):
     - Create or update when a module/feature is created, refactored, or completed, linking back to the session and ADRs.
   - **Update `.agent-logs/Home.md`** (Map of Content):
     - Register every new session, ADR, module note, and feature note so **zero orphan notes** exist in the graph.
4. Use the templates in `.agent-logs/_templates/` for consistency. Only pure read-only Q&A with no repo changes and no new decisions may skip creating a session log.
