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
  alert: "#C43A2B"
  alert-text: "#A52F22"
  alert-bg: "#FDE7E3"
  rust: "#8A3A12"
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
  sm: "12px"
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
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.white}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    height: "58px"
  button-secondary:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.body-strong}"
    rounded: "{rounded.pill}"
    height: "58px"
  button-check-in:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.white}"
    typography: "{typography.title}"
    rounded: "{rounded.pill}"
    height: "72px"
  button-check-in-round:
    backgroundColor: "{colors.dot-orange}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    size: "164px"
  card:
    backgroundColor: "{colors.white}"
    rounded: "{rounded.lg}"
    padding: "16px 20px"
  hero:
    backgroundColor: "{colors.mint}"
    rounded: "28px"
    padding: "22px"
  chip-person:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    height: "46px"
  chip-person-selected:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    height: "46px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: "58px"
shadows:
  card: "0 6px 18px rgba(21,22,58,0.07)"
  float: "0 14px 34px rgba(21,22,58,0.16)"
  glow: "0 10px 24px rgba(67,56,202,0.28)"
---

# Design System: Mira

This is the **"Evolve Mira"** redesign (built Nov–Dec 2026 from the Figma file `5MBkExqpjvKxLTUF6rk4Gg`, pages **Redesign · Design system** and **Redesign · Screens**). It keeps Mira's palette, its two typefaces and Dot, and borrows bolder cards, soft shadows, pill buttons and a Dot who talks. `REDESIGN.md` explains where each idea came from and what was deliberately left out.

## Overview

**Creative North Star: "The Morning Porch"**

Mira should feel like a neighbour's wave from the porch: warm, unhurried, the same every morning. The canvas is a soft lilac-grey. Each screen has **one main thing** (usually a coloured hero card) and **one main action** (an indigo pill). Dot greets and explains in a speech bubble, and cheers when someone checks in. Silence means everything is fine, so the resting state of every screen is quiet. Colour speaks only when status changes: mint for okay, lilac while waiting, peach (sun) when missed, and alert red only when someone needs help.

The system is built for the least steady hand and the weakest eyes in the family. Type is large and heavy enough to read without glasses. Targets are big and well spaced. Every status is said in words as well as colour.

**Key characteristics:**
- Soft lilac canvas (#F5F4FA); white cards that sit on it with a soft shadow, not a hairline.
- One indigo pill per screen with a glow, often with a white arrow chip on the right.
- A hero card at the top of Home that changes colour with the answer to "Is Lin okay?".
- Uppercase slate section titles over stacks of white cards.
- Dot with a speech bubble on welcome, setup and help; Dot cheering on "done" screens; never on missed or error screens.
- Native tabs on phones; a floating white pill tab bar on the web build.

## Colors

The tokens are `Colors.*` in `src/constants/theme.ts`; never write hex values in screens.

### Primary
- **Porch Indigo** (`indigo`): the main button, selection, links, toggles "on", the selected person chip.
- **Night Ink** (`ink`): headings and body text.

### Status surfaces (always with their own dark text)
- **Mint** (`mint`) with `mintText` / `mintDeep` / `mintInk`, and **Teal** (`teal`) for rings and check marks: checked in, okay, done, privacy notes.
- **Lilac** (`lilac`, `lilacPale`) with `indigo`: waiting, "today", icon tiles, the selected option card.
- **Sun** (`sun`) with `rust`: missed, late, invite pending.
- **Amber** (`amber`) with `amberText`: "not yet", practice run, warnings.
- **Alert** (`alert`, `alertText`, `alertBg`): only "I need help", delete and real errors.

### Neutral
- **Canvas** (`canvas`): every screen background.
- **Slate** (`slate`): secondary text and section titles; 7.2:1 on white.
- **Border** (`border`, `borderStrong`): input and outline-button borders, the paused hero.
- **White**: cards, sheets, inputs.
- **Dot Orange** (`dotOrange`): Dot, and the round "I'm okay" button on the practice run and Mo's check-in (with `sun` and `rgba(255,159,107,0.35)` rings). Never text, never a status.

### Named rules
**The Word-and-Colour Rule.** Status is never shown by colour alone. Each coloured status carries a word ("Okay today", "Waiting", "Missed", "Said yes", "Not yet").

**The Same-Hue Text Rule.** Text on a pastel surface uses that hue's dark token (mint → mintText/mintDeep, sun → rust, amber → amberText), never grey. Every pairing reaches 4.5:1.

**The No-Grey-Whisper Rule.** No body or helper text lighter than slate. `muted` (#8B8DA3) is retired.

## Typography

**Display font:** Bricolage Grotesque (`FontFamily.*`), for screen titles, hero titles and the "I'm okay" label.
**Body font:** Figtree (`FigtreeFont.*`), for everything people read.

### Hierarchy
- **Display** (Bricolage 800, 38px): Welcome and "You're all set" moments.
- **Screen title** (Bricolage 700, 34px): tab screen titles ("Settings", "History").
- **Hero title** (Bricolage 800, 28–32px): "Lin is okay", "Time to check in", "Thanks, Mo!".
- **Header title** (Figtree 700, 19px): the title beside a round back or close button on pushed screens.
- **Body** (Figtree 500, 17px): explanations. Short lines, 2–3 lines per paragraph.
- **Row / button label** (Figtree 700–800, 17–19px).
- **Section title** (Figtree 800, 14px, uppercase, letterSpacing 0.8, slate): "YOUR CHECK-INS".
- **Hint / caption** (Figtree 500–600, 14–15px). 14px is the floor.

### Named rules
**The 14px Floor Rule.** No text below 14px, at any scale, on any screen.

**The Scale-With-Them Rule.** All text goes through `AppText`, so "Bigger text" (×1.15) and system font scaling apply. No fixed heights on text rows, and no truncating names or status.

**The Weight-Not-Size Rule.** Pick a weight with `fontFamily`, never `fontWeight`.

## Layout

One column with 20–24px side gutters on a 390pt design. Cards stack with 10–16px gaps; sections are 20–24px apart. Pushed screens start with a row: round back (or close) button, then a 19px header title. Tab screens start with a big title (or the Home greeting with the date above it). Main buttons sit at the end of the content, or pinned above the safe area on setup steps. Tab screens use `SafeAreaView edges={["top","left","right"]}`.

## Elevation & Depth

Depth comes from three soft shadows, `Shadows.*` in `theme.ts`:
- **card**: white cards, option cards, settings rows, the round back/close buttons.
- **float**: things that hover over the screen: sheets, the web tab bar.
- **glow**: the screen's main indigo button (and the indigo contact card in Help), in indigo.

**The One-Glow Rule.** At most one glowing element per screen, and it is the thing to tap. Hero cards are coloured blocks with no shadow.

## Shapes

Soft, generous rounding. Buttons, chips and status pills are full pills (999). Cards are 22–24px, hero cards 28px, inputs 18px, icon tiles 14–16px. Round buttons (back, close, gear, call) are circles 48–52px across.

## Components (shared, in `src/components/`)

### Buttons
- **`PrimaryButton`**: indigo pill, 58px tall, white Figtree Bold 19, glow, optional white arrow chip on the right (`arrow`), `busy` and `disabled` states. One per screen.
- **`SecondaryButton`**: white pill, 58px, 1.5px border; "Not now", "Cancel".
- **Text links**: indigo Figtree ExtraBold 17 ("Sign out"); red for "Delete my account". At least 48px tall.
- **"I'm okay"**: an indigo pill at least 72px tall on the self Home (`self-check-in-card.tsx`); a 164px peach circle with two rings on the practice run and Mo's check-in (`invitedHome.tsx`).
- **`BackButton` / `CloseButton`**: white 48–52px circles with `Shadows.card`.
- **Pressed state**: scale 0.97–0.98 with opacity 0.9; opacity only under Reduce Motion.

### Cards
- **`Hero`** (`hero-card.tsx`): the big coloured card, tones `okay` (mint), `waiting` (lilac), `missed` (sun), `invite`, `plain`, `paused`, with an uppercase label, Bricolage title, a line, optional art (Dot) and children.
- **`OptionCard`**: a white choice card with an icon tile and radio; selected = lilacPale fill and indigo border.
- **`SettingsSection` / `SettingsRow` / `SettingsSwitch`** (`settings-rows.tsx`): an uppercase title, then one white card per setting. A row without `onPress` is read-only (no chevron).
- **`FaqRow`**: a white question card that opens with + / ×.
- **`StatusPill`**: pastel pill with a coloured dot and a word.
- **Privacy note**: a mint card with a teal lock.

### Inputs
- **`TextField`**: label above, white, 1.5px border, 18px radius, 58px tall. Focus: 2px indigo. Error: words under the field and a red border, shown only after the first try. A slate hint goes under the field.

### Navigation
- **Tabs**: native tabs (`NativeTabs`) on phones: Liquid Glass on iOS 26, Material on Android, indigo tint, `minimizeBehavior="never"`. On the web, `_layout.web.tsx` uses `web-tab-bar.tsx`: a floating white pill with a filled indigo active tab.
- **Sheets**: `bottom-sheet.tsx` (slide up, fade, drag down to close). A sheet that asks a question ends with a `PrimaryButton` and a `SecondaryButton` "Not now".

### Dot (signature)
Dot is drawn only by `components/dot.tsx`, in its **wave** and **cheer** poses (`ringColor` / `fillColor` may change the ring, e.g. teal ring with white fill on mint screens). `DotSays` and `SpeechBubble` put a short sentence beside Dot. Dot appears on welcome, setup, help, "all set" and "thanks"; never on missed, alert or error screens.

## Do's and Don'ts

### Do
- **Do** use `Colors.*`, `Shadows.*`, `FontFamily.*` / `FigtreeFont.*` and the shared components above.
- **Do** give every pressable at least 44×44 (48 preferred) and a real `accessibilityRole` and label.
- **Do** pair every status colour with a word.
- **Do** respect Reduce Motion with `useReduceMotion()`.

### Don't
- **Don't** set text below 14px or lighter than slate.
- **Don't** put more than one glowing button on a screen.
- **Don't** put Dot on missed, alert or error screens, or draw a new Dot.
- **Don't** use red as decoration; it means someone needs help.
- **Don't** fix the height of a text container.
- **Don't** replace the native tab bar on phones.
