---
name: no-slop-ui
description: >
  Generates strict, developer-grade React Native / Expo UI implementation prompts
  and runs a post-build visual audit to eliminate generic AI design patterns
  (card bloat, pill overuse, gradients, weak hierarchy, fake copy).
---

# no-slop-ui

## Purpose

Prevent generic AI-generated UI by replacing vague aesthetic requests ("make it clean and modern")
with a locked token system, strict component primitives, explicit anti-patterns, and a mandatory
post-build audit.

## Inputs Required Before Generating a Screen Prompt

1. **Screen Goal**: The single primary job of the screen (e.g., "Record an amount in <3s").
2. **Data Shape**: Real, messy domain data (e.g., "₹1,24,500", "Electricity bill - BSES Rajdhani", "Uncategorized").
3. **Existing Tokens / Primitives**: Reference existing theme tokens and components; never invent new ones ad hoc.

---

## Step 1: Hard Bans (Auto-Reject If Present)

Never generate or accept any screen containing:

- **Card bloat**: Wrapping every list item or section in rounded cards, or nesting cards inside cards.
- **Shape laziness**: One global border-radius (e.g., `16` or `9999` pills) applied to buttons, chips, and inputs alike.
- **Outlined button spam**: Using ghost/outlined buttons as the default secondary or primary action.
- **Decorative chrome**: Gradients (backgrounds, buttons, text, charts), glow effects, heavy drop shadows, glassmorphism, or animated borders.
- **Icon noise**: Emojis used as icons, or every list row prefixed by an icon inside a colored rounded square.
- **AI copywriting tells**: "Welcome back!", ALL-CAPS eyebrow labels above every heading, arrow glyphs appended to button text (`Save →`), or placeholder data (`Jane Doe`, `$100.00`, `Lorem ipsum`).
- **Gratuitous motion**: Staggered list entrance animations or bouncy springs on static content.

---

## Step 2: Mandatory Design System Constraints (React Native / Android)

Every generated UI prompt MUST lock these rules before describing layout:

### 1. Color & Surface Hierarchy

- **Surface ladder** (design Light and Dark separately—never invert):
  - `bg.canvas` (app background)
  - `bg.surface` (sheets, modals, sticky headers)
  - `bg.subtle` (pressed states, inactive segmented control tracks)
  - `border.hairline` (`StyleSheet.hairlineWidth`, low-contrast divider)
- **Ink ladder**: `ink.primary`, `ink.secondary`, `ink.muted`.
- **Accent discipline**: Exactly ONE primary accent color, reserved strictly for the primary action and active selection states.
- **Semantic money colors**: Muted green for income, neutral primary ink (or restrained red only when over-budget/destructive) for expenses—applied to the **amount text only**, never as row backgrounds.
- **Category identity**: Small monochrome glyph or 8dp dot in a muted category hue. Never a tinted tile.

### 2. Typography & Numbers

- **One typeface family**: System default (`Roboto` on Android) unless explicitly overridden.
- **Locked type ramp** (no arbitrary font sizes):
  - `display`: 36–44sp (Capture amount only), bold, `fontVariant: ['tabular-nums']`
  - `title`: 20sp, semibold (screen headers)
  - `body`: 15sp, regular/medium (row titles, inputs)
  - `meta`: 13sp, regular (timestamps, account tags, secondary labels)
- **Financial alignment**: All monetary values right-aligned with `tabular-nums` so digits stack vertically.

### 3. Spacing, Radius & Touch

- **4pt grid only**: `4, 8, 12, 16, 24, 32`. No `10`, `14`, `18`, or `22`.
- **Semantic radius scale**:
  - `0dp`: Full-bleed list rows separated by `StyleSheet.hairlineWidth`
  - `6dp`: Compact chips, badges, inline inputs
  - `10dp`: Primary filled buttons, segmented controls
  - `16dp`: Bottom sheets and modals only
- **Android-first ergonomics**:
  - Minimum `48dp` touch target on every interactive control (`hitSlop` where visual bounds are smaller).
  - Use `Pressable` with `android_ripple` for native tactile feedback.
  - Primary action and numeric pad anchored in the lower half of the screen for one-handed thumb reach.

### 4. Button & List Rules

- **Buttons**: Maximum ONE filled primary button per screen. Secondary actions are plain text buttons (no border, no fill). Destructive actions are text-only until a confirmation sheet.
- **Lists**: Flat rows separated by hairline dividers with sticky date/section headers—reads like a dense, calm ledger.

---

## Step 3: Prompt Output Template

When invoked for a specific screen, output a build prompt with these exact sections:

1. **Screen Purpose & Hierarchy**: The 1 primary action and what recedes into secondary metadata.
2. **Locked Tokens**: Exact hex values (Light + Dark), type roles, spacing, and radii used on this screen.
3. **Layout Structure**: Top-to-bottom component tree using flat rows, dividers, and thumb-zone placement.
4. **Interaction & Feedback**: Press states (`android_ripple`), haptics, keyboard/keypad behavior, and zero-lag transitions.
5. **Edge & Stress States**: Explicit layout behavior for:
   - Empty state (concise, actionable, no illustration)
   - Long text (e.g., 45-character note truncation rules)
   - Large numbers (e.g., `₹12,45,678.50`)
   - Android largest system font scale

---

## Step 4: Post-Build Audit Checklist

Before marking any screen done, verify every item:

- [ ] Can you spot the single primary action in under 1 second?
- [ ] Zero cards wrapping list items? Zero nested containers?
- [ ] Are all numbers right-aligned with `tabular-nums`?
- [ ] Does every spacing value come strictly from `4, 8, 12, 16, 24, 32`?
- [ ] Are all touch targets ≥ 48dp with native `android_ripple`?
- [ ] Zero gradients, zero emoji icons, zero outlined primary buttons, zero AI placeholder copy?
- [ ] Do both Light and Dark themes pass WCAG AA contrast?
- [ ] Does the layout hold up with empty data and a 40+ character note?
