---
type: decision
id: ADR-0007
date: 2026-11-27
status: accepted
tags:
  - adr
  - design
  - minimal
  - accessibility
related:
  - "[[Home]]"
  - "[[sessions/2026-11-27-minimal-design-redesign]]"
affected_modules:
  - "[[modules/core]]"
  - "[[modules/capture]]"
  - "[[modules/transactions]]"
  - "[[modules/budgets]]"
  - "[[modules/accounts]]"
  - "[[modules/insights]]"
  - "[[modules/settings]]"
---

# ADR-0007: Minimal Editorial Design System & Warm-Stone / Obsidian Tokens

> Back to [[Home]] · Recorded in [[sessions/2026-11-27-minimal-design-redesign]]

## Status
`accepted`

## Context
The v0.1.0 UI relied on generic blue Material colors (`#F8F9FA` canvas, `#0B57D0`/`#2563EB` accents), duplicated screen and sheet headers across 7+ screens, hardcoded white button ripples (`rgba(255,255,255,0.2)`), mild FAB shadows (`elevation: 2`), and inconsistent chip/swatch treatments (`TagsScreen` circular pills vs `CategoriesScreen` compact tiles). Adopting the `minimal` design skill alongside `no-slop-ui` rules required a cohesive, bold minimal design system without slowing `<3s` capture or adding visual bloat.

## Options Considered
1. **Color-only swap to blue/indigo (`#312C85`)**: Keeps generic UI structure intact and risks weak visual contrast between interactive text actions and dark ink in dark mode unless two accent hues are maintained.
2. **Warm-Stone & Obsidian Monochrome Minimal System (`#F4F4F1` / `#0C0C09`)**: Adopts the `minimal` skill's exact foundation tokens (`surface=#F4F4F1`, `primary=#0C0C09`, `text=#0C0C09`, `4/8/12/16/24/32` spacing), tunes semantic green/amber/crimson money colors for strict WCAG 2.2 AA (`>= 4.5:1`) across all three Light and Dark surfaces, introduces `rippleOnAccent` and `border.strong`, and unifies every screen and sheet onto `ScreenHeader` and `SheetHeader`.

## Decision
Adopted **Option 2**:
- **Light Mode**: Warm alabaster stone canvas (`#F4F4F1`), pure paper rows/sheets (`#FFFFFF`), subtle stone tracks/inputs (`#EAEAE4`), warm hairlines (`#D6D6CE`), obsidian ink & primary actions (`#0C0C09` / `#F4F4F1` `onAccent`), and AA-tuned semantic money ink (`#126F31` income, `#92400E` warning, `#B91C1C` danger).
- **Dark Mode**: Independent obsidian/warm-charcoal hierarchy (`#0C0C09` canvas, `#161612` surface, `#22221D` subtle, `#2E2E27` hairline, `#F4F4F1` chalk primary/ink, `#4ADE80` / `#FBBF24` / `#F87171` semantic money ink) with `rippleOnAccent` (`rgba(12, 12, 9, 0.16)`) so primary button ripples remain visible on light-chalk dark-mode buttons.
- **Component Unification**: Consolidated custom headers and sheet headers onto `ScreenHeader` (supporting `titleSlot` for month switchers) and `SheetHeader`, removed FAB `elevation: 2` shadows in favor of `border.strong` hairlines, unified active chip selection (`1.5` `border.strong` + `bg.surface`), standardized color swatches (`48x48` `radius.compact`), and grouped `MoreScreen` / `InsightsScreen` with clean whitespace (`24dp` top rhythm) and sentence-case `sectionTitle` headers.
- **Verification**: Added automated WCAG 2.2 AA contrast (`>= 4.5:1`) and 4pt-grid token tests in `src/core/__tests__/core.test.ts`.

## Consequences
- Every Light and Dark surface/foreground pair meets WCAG 2.2 AA (`>= 4.59:1` dark, `>= 5.20:1` light) verified by unit test.
- Zero custom font files or runtime theming overhead were added, preserving sub-3s cold/warm capture speed.
- Future screens MUST use `ScreenHeader`, `SheetHeader`, `theme.colors.rippleOnAccent` on `accent` fills, and `theme.typography.*` tokens without inline `fontWeight` overrides or shadows.

## Affected Modules & Files
- [[modules/core]] — `src/core/theme.ts`, `src/core/ui/*`, `src/core/__tests__/core.test.ts`
- `app.json`, `src/app/(tabs)/_layout.tsx`
- All module UI screens under `src/modules/*/ui/`
