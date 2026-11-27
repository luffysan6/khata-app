---
type: session
date: 2026-11-27
status: completed
tags:
  - session
  - skills
  - antigravity
  - design
related:
  - "[[Home]]"
  - "[[decisions/ADR-0002-canonical-agents-md-and-skill-discovery]]"
files_changed:
  - .agents/skills.json
---

# Session: Register Awesome Design Skills in `.agents/skills.json`

> Back to [[Home]]

## Context & Goal
User added `.agents/.skills/awesome-design-skills-main/` (67 `typeui.sh` design skills nested two levels deep under `.agents/.skills/awesome-design-skills-main/skills/`) and chose to register all 67 skills in `.agents/skills.json` for Antigravity discovery.

## Summary of Updates
- Added `.agents/.skills/awesome-design-skills-main/skills` to `.agents/skills.json` alongside `.agents/.skills` (`no-slop-ui`).
- Verified all 67 skill subdirectories contain valid `SKILL.md` YAML frontmatter (`name` + `description`).

## Decisions Made
- Updated [[decisions/ADR-0002-canonical-agents-md-and-skill-discovery|ADR-0002]].

## File-by-File Changes

| File | Action | Summary of Change & Reason |
| :--- | :--- | :--- |
| `.agents/skills.json` | modified | Added `.agents/.skills/awesome-design-skills-main/skills` entry so Antigravity scans all 67 new design skills one level deep |

## Verification
- Directory + frontmatter check across `.agents/.skills/awesome-design-skills-main/skills`: `Dirs: 67 | Missing SKILL.md: 0 | Bad frontmatter: 0`.
- `npm.cmd run typecheck` untouched (config-only change; no TS/TSX edits).

## Follow-ups & Open Risks
- Reload / start a new Antigravity turn or session if the `<skills>` list in UI caches at conversation creation; note `AGENTS.md` / `no-slop-ui` rules still govern Ledger React Native components.
