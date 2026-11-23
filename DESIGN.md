---
name: Mira
description: A calm daily check-in that keeps family close.
colors:
  indigo: "#4338CA"
  ink: "#15163A"
  canvas: "#F5F4FA"
  lilac: "#E7E4FB"
  lilac-soft: "#EEEDFB"
  mint: "#DDF3EE"
  mint-text: "#08665A"
  teal: "#0B7A66"
  sun: "#FFE8DB"
  sun-text: "#A8440F"
  sun-deep: "#8A3509"
  amber: "#FFF1D6"
  amber-text: "#7A4B00"
  dot-orange: "#FF9F6B"
  slate: "#54566E"
  border: "#E6E4EF"
  border-strong: "#DCD9E8"
  white: "#FFFFFF"
typography:
  display:
    fontFamily: "Bricolage Grotesque ExtraBold"
    fontSize: "38px"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-1px"
  headline:
    fontFamily: "Bricolage Grotesque ExtraBold"
    fontSize: "32px"
    fontWeight: 800
    lineHeight: 1.1
    letterSpacing: "-0.5px"
  title:
    fontFamily: "Bricolage Grotesque ExtraBold"
    fontSize: "22px"
    fontWeight: 800
    lineHeight: 1.2
  body:
    fontFamily: "Figtree Medium"
    fontSize: "17px"
    fontWeight: 500
    lineHeight: 1.45
  body-strong:
    fontFamily: "Figtree Bold"
    fontSize: "17px"
    fontWeight: 700
    lineHeight: 1.35
  label:
    fontFamily: "Figtree ExtraBold"
    fontSize: "15px"
    fontWeight: 800
    lineHeight: 1.3
  caption:
    fontFamily: "Figtree SemiBold"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.35
rounded:
  sm: "14px"
  md: "18px"
  lg: "24px"
  xl: "32px"
  pill: "999px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    height: "64px"
    padding: "8px 8px 8px 24px"
  button-check-in:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.white}"
    typography: "{typography.headline}"
    rounded: "{rounded.xl}"
    height: "120px"
  button-secondary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.lg}"
    height: "56px"
  button-warm:
    backgroundColor: "{colors.sun}"
    textColor: "{colors.sun-deep}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.lg}"
    height: "56px"
  card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.lg}"
    padding: "20px"
  card-status-ok:
    backgroundColor: "{colors.teal}"
    textColor: "{colors.white}"
    rounded: "{rounded.xl}"
    padding: "24px"
  chip-person:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "48px"
  chip-person-selected:
    backgroundColor: "{colors.lilac}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "48px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: "56px"
---

# Design System: Mira

## Overview

**Creative North Star: "The Morning Porch"**

Mira should feel like a neighbor's wave from the porch: warm, unhurried, the same every morning. The canvas is a soft lilac-grey. Each screen has one clear action in deep ink, and Dot appears as a greeting, not as decoration. Nothing competes for attention. Silence means everything is fine, so the resting state of every screen is quiet. Color speaks only when status changes: mint for checked in, amber for waiting or late, sun for a warm action, and alert red only when someone needs help.

The system is built for the least steady hand and the weakest eyes in the family. Type is large and heavy enough to read without glasses. Targets are big and well spaced. Every status is said in words as well as color. Rounded, generous shapes make it feel friendly and safe to tap; it never looks like a dashboard.

**Key Characteristics:**
- Soft lilac canvas (#F5F4FA), white flat cards with a hairline border, one ink pill CTA per screen.
- Bricolage Grotesque ExtraBold headings that are friendly and rounded; Figtree for everything you read.
- Status in pastel surfaces with dark same-hue text, always paired with a word and an icon.
- Dot (the orange mascot) greets on welcome, setup and check-in screens only, never on alert screens.
- Native platform chrome: system tabs, sheets and back gestures.

## Colors

A calm cool-neutral base with one confident indigo and warm, pastel status surfaces.

### Primary
- **Porch Indigo** (indigo): selection, links, the toggle "on" state, and the big "I'm okay" button. The one tint for interactive state.
- **Night Ink** (ink): headings, body text and the main CTA pill. Ink is the action color, and indigo is the selection color.

### Secondary
- **Morning Mint** (mint) with **Mint Ink** (mint-text) and **Deep Teal** (teal): "checked in" and "on time". Teal fills the hero status card with white text.
- **Sunrise** (sun) with **Sun Text** (sun-text) and **Sun Deep** (sun-deep): warm actions such as "Check in now" and "I need help", and the "late" state.
- **Amber Light** (amber) with **Amber Ink** (amber-text): waiting, pending invites and "not yet".

### Neutral
- **Porch Canvas** (canvas): every screen background.
- **Slate** (slate): secondary text; 7.2:1 on white, 6.6:1 on canvas.
- **Hairline** (border) and **Firm Hairline** (border-strong): card borders, input borders and unselected rings.
- **White** (white): cards, sheets and inputs.
- **Dot Orange** (dot-orange): reserved for Dot and tiny confetti accents beside Dot. Never text, never a status.

### Named Rules
**The Word-and-Color Rule.** Status is never shown by color alone. Each colored status carries a word ("Checked in", "Late", "Missed", "Waiting") and an icon.

**The Same-Hue Text Rule.** Text on a pastel surface uses that hue's dark token (mint → mint-text, sun → sun-deep or sun-text, amber → amber-text), never grey. Every pairing reaches 4.5:1.

**The No-Grey-Whisper Rule.** No body or helper text lighter than slate. The old muted grey (#8B8DA3, 3.0:1 on canvas) is being retired.

## Typography

**Display Font:** Bricolage Grotesque (ExtraBold 800; Bold 700 in older screens)
**Body Font:** Figtree (Medium 500 to ExtraBold 800)

**Character:** Bricolage gives friendly, slightly quirky headlines that feel human. Figtree is clear and open at large sizes, so it carries everything people actually read.

### Hierarchy
- **Display** (800, 38px, 1.08): Welcome and "you're all set" moments only.
- **Headline** (800, 32px, 1.1): screen greetings ("Good morning, Jordan") and the "I'm okay" label.
- **Title** (800, 22px, 1.2): card titles and status lines ("Lin is okay today").
- **Body** (Figtree 500, 17px, 1.45): explanations and helper text. Lines stay short; 2–3 lines per paragraph.
- **Body strong** (Figtree 700, 17px): button labels and list-row titles.
- **Label** (Figtree 800, 15px): section labels, chips and tab-like controls.
- **Caption** (Figtree 600, 14px): dates and timestamps. 14px is the absolute floor.

### Named Rules
**The 14px Floor Rule.** No text below 14px, at any scale, on any screen.

**The Scale-With-Them Rule.** All text goes through `AppText`, so the in-app "Bigger text" setting (×1.15) and system font scaling apply. Containers grow with the text: no fixed heights on text rows, and no single-line truncation on names or status.

**The Weight-Not-Size Rule.** Set `fontFamily` (FontFamily.* or FigtreeFont.*) to pick a weight, never `fontWeight`.

## Layout

A single column with 24px side gutters on a 390pt-wide design. Cards stack with 12–16px gaps, and sections are separated by 24–32px. `useScreenScale` shrinks only vertical gaps and the largest headlines on short phones (under 780pt tall), so an iPhone SE fits without scrolling where possible; on regular phones the design spacing is exact. Bottom CTAs sit at the end of the content, or are pinned above the safe area on setup steps. Tab screens use `SafeAreaView edges={["top","left","right"]}` and leave room for the native tab bar.

## Elevation & Depth

Flat by default. Cards are white on the canvas with a 1px hairline border, and depth comes from tone (white on lilac-grey), not shadow.

### Shadow Vocabulary
- **Action lift** (shadowColor ink or indigo, offset 0/8, radius 20, opacity ≈0.25; Android elevation 6): only on the screen's primary action, the ink CTA pill or the "I'm okay" button.

### Named Rules
**The Flat-Plus-One-Lift Rule.** At most one lifted element per screen, and it is the thing to tap. Cards, chips and list rows never cast shadows.

## Shapes

Soft, generous rounding throughout. Cards are 24px, the hero status card and the "I'm okay" button 32px, inputs and small tiles 18px, and CTAs, person chips and status pills are full pills. Icon chips inside buttons are circles. Corners are never sharp; the friendliest shape wins.

## Components

### Buttons
- **Primary CTA:** an ink pill, at least 64px tall, with white Figtree Bold text centered and a white circular arrow chip (indigo-or-ink arrow) inset on the right. One per screen, with the action lift.
- **"I'm okay":** an indigo rounded rectangle at least 120px tall (32px radius), with a white headline label and a smaller subline ("Check in for today"). The biggest target in the app.
- **Secondary:** a white card button with a hairline border, at least 56px, icon on the left in a tinted square ("Call Lin").
- **Warm:** sun background with sun-deep text ("I need help", "Check in now").
- **Text link:** indigo Figtree Bold ("I already have an account"), with at least a 48px hit area.
- **Pressed state:** scale to 0.97 with opacity 0.9 (no motion under Reduce Motion: opacity only).

### Chips
- **Person chip:** a white pill with a 32px avatar circle (initial on a pastel), the name in ink, and a hairline border. Selected: lilac fill with a 2px indigo ring.
- **Status pill:** a pastel fill with same-hue text and an icon (✓ Checked in, ⏱ Waiting, ! Missed).

### Cards / Containers
- **Corner Style:** 24px (32px for the hero).
- **Background:** white; the hero status card is teal (ok), sun (late) or alert (missed).
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1px border (#E6E4EF).
- **Internal Padding:** 20px (24px for the hero).

### Inputs / Fields
- **Style:** white, 1px border-strong, 18px radius, at least 56px tall, ink 17px text.
- **Focus:** a 2px indigo border.
- **Error:** the message is in words under the field (alert text color with an icon), and the border turns alert. Never color alone.

### Navigation
- **Tabs:** native tabs (`NativeTabs`): Liquid Glass on iOS 26 and Material on Android, with labels always shown, indigo tint and `minimizeBehavior="never"`. The Figma boards draw a floating ink bar; that is a Figma-only illustration, and the app keeps the native bar (decision, Nov 2026).
- **Back:** the shared `BackButton` (a 48px circle) plus the system edge-swipe / predictive Back.
- **Sheets:** `components/bottom-sheet.tsx`: slide up, fade, drag down to close.

### Dot (signature)
Dot is drawn only by `components/dot.tsx` in its existing wave and cheer poses. It is never redrawn, recolored or given new poses. It appears on welcome, setup, "all set" and the time-to-check-in moment, and never on alert, missed or error screens (use icons there).

## Do's and Don'ts

### Do:
- **Do** use `Colors.*` from `src/constants/theme.ts`; no hex literals in screens.
- **Do** give every pressable at least 48×48 of hit area, and the "I'm okay" button at least 120px of height.
- **Do** pair every status color with a word and an icon.
- **Do** keep text on pastel surfaces in that hue's dark token (at least 4.5:1).
- **Do** respect Reduce Motion with `useReduceMotion()` (fade instead of rise or scale).

### Don't:
- **Don't** set text below 14px or lighter than slate.
- **Don't** put Dot on alert, missed or error screens, or draw a new Dot.
- **Don't** add shadows to cards; only the primary action lifts.
- **Don't** fix the height of a text container; let it grow with Bigger text and Dynamic Type.
- **Don't** replace the native tab bar or back gesture with custom chrome.
