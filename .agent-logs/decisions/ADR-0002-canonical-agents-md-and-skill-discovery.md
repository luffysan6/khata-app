---
type: decision
id: ADR-0002
date: 2026-11-27
status: accepted
tags:
  - adr
  - rules
  - antigravity
  - skills
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[sessions/2026-11-27-register-awesome-design-skills]]"
  - "[[decisions/ADR-0001-agent-logs-obsidian-knowledge-graph]]"
affected_modules: []
---

# ADR-0002: Canonical `AGENTS.md` Rule File & Skill Discovery Fix

> Back to [[Home]] · Recorded in [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]

## Status
`accepted`

## Context
During workspace auditing, two Antigravity customization mismatches were discovered:
1. Project rules lived in `Agent.md` (singular), whereas Antigravity automatically discovers directory-based workspace rules from `AGENTS.md` or `GEMINI.md`.
2. The `no-slop-ui` skill existed at `.agents/.skills/no-slop-ui/SKILL.md` (leading dot on `.skills`), while `Agent.md` referenced `.agents/skills/no-slop-ui/SKILL.md` and Antigravity's default scan expects `.agents/skills/*/SKILL.md` or explicit declaration in `.agents/skills.json`.

## Options Considered
1. **Rename `Agent.md` -> `AGENTS.md` and move `.agents/.skills` -> `.agents/skills`**: Clean, but could break external scripts or references expecting the original paths.
2. **Add `AGENTS.md` as the canonical auto-loaded rule file + keep `Agent.md` synced, and add `.agents/skills.json` pointing to `.agents/.skills`**: Preserves existing paths while fixing Antigravity automatic discovery for both rules and skills.

## Decision
Choose Option 2:
- Create `AGENTS.md` at the repository root containing all active project, scalability, UI, verification, and `.agent-logs/` rules (no YAML frontmatter, under 24 KB).
- Update `Agent.md` to reference `AGENTS.md`, mirror key rules, and fix the documented skill path to `.agents/.skills/no-slop-ui/SKILL.md`.
- Add `.agents/skills.json` declaring `.agents/.skills` (and subsequently `.agents/.skills/awesome-design-skills-main/skills` for all 67 added design skills while retaining `no-slop-ui` precedence for React Native UI builds).

## Consequences
- Antigravity automatically loads workspace rules (`AGENTS.md`) and discovers `no-slop-ui` (`skills.json`) without moving existing files.
- Both `AGENTS.md` and `Agent.md` must stay aligned on future rule edits (or `Agent.md` kept as a pointer).

## Affected Files
- `AGENTS.md`
- `Agent.md`
- `.agents/skills.json`
