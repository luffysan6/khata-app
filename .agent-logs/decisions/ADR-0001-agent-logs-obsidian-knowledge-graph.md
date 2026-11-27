---
type: decision
id: ADR-0001
date: 2026-11-27
status: accepted
tags:
  - adr
  - process
  - obsidian
  - agent-logs
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]"
  - "[[decisions/ADR-0002-canonical-agents-md-and-skill-discovery]]"
affected_modules:
  - "[[modules/core]]"
---

# ADR-0001: Obsidian-Linked `.agent-logs/` Knowledge Graph

> Back to [[Home]] · Recorded in [[sessions/2026-11-27-roadmap-scalability-and-logging-setup]]

## Status
`accepted`

## Context
As `working-title-ledger` moves beyond v0.1.0 (Phases 1–6) into iterative feature phases and architectural refactoring, future users and coding agents need durable project memory: why decisions were made, what files changed in each session, and what scalability debt exists in each module. Chat transcripts alone are fragmented and ephemeral.

## Options Considered
1. **Single flat `CHANGELOG.md`**: Easy to append, but mixes high-level release notes with deep architectural rationale and becomes hard to query by module or decision.
2. **Structured `.agent-logs/` Markdown vault with Obsidian wikilinks**: Separates `sessions/`, `decisions/` (ADRs), `modules/`, `features/`, and `_templates/`, connected via `folder/note` wikilinks, YAML frontmatter, and a central [[Home]] MOC. Works natively in Obsidian Graph View as well as plain text editors and agent file reads.

## Decision
Adopt `.agent-logs/` as a committed, Obsidian-linked Markdown knowledge base enforced by [[decisions/ADR-0002-canonical-agents-md-and-skill-discovery|AGENTS.md]] Section 5:
- Every non-trivial change creates or updates a session log under `.agent-logs/sessions/YYYY-MM-DD-<slug>.md` with a file-by-file change table and verification output.
- Significant architectural, schema, or UX choices create numbered ADRs under `.agent-logs/decisions/ADR-NNNN-<slug>.md`.
- Affected [[modules/core|module notes]] and feature notes are linked via Obsidian wikilinks and registered in [[Home]] so zero orphan notes remain.

## Consequences
- Future agents and developers can open `.agent-logs/` directly in Obsidian (or start by reading `.agent-logs/Home.md`) to trace every decision back to its session and changed files.
- Agents incur a small documentation step at the end of every non-trivial task, guided by templates in `_templates/`.

## Affected Files
- `AGENTS.md`
- `Agent.md`
- `.agent-logs/Home.md`
- `.agent-logs/_templates/*`
