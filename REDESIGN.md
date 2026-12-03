# Mira redesign

A UI/UX redesign of Mira, built in Figma from seven reference screenshots of unrelated apps. The references were studied for their design language only; none of their content or flows was copied.

**Direction chosen: "Evolve Mira."** Keep Mira's indigo, lilac and mint, its two typefaces and Dot, and borrow the references' patterns. The app should still look like Mira, and stay readable for older adults.

## Where it is

Figma file: https://www.figma.com/design/5MBkExqpjvKxLTUF6rk4Gg

| Page | What's on it |
|---|---|
| Mira screens | The current approved designs. Unchanged. |
| Redesign · Design system | Colours, type, spacing, corners, shadows, icons, Dot and every component, with examples |
| Redesign · Screens | All 39 screens (every route in the app, plus states and sheets), and small-phone and large-phone versions of two of them |

To play the prototype: open **Redesign · Screens**, press Play, and pick a flow: *Caregiver: getting started*, *Sign in*, *Caregiver: a missed day*, *Checking in for myself (Ana)*, *Checking in (Mo)*, or *A backup (Sam)*. About 100 links connect the screens, including every tab bar.

**Not to be confused with "Mira V3"**, a separate Figma file with its own 33-screen indigo design. This redesign lives only in the file above.

## The design system

**Reused from the existing file** (not changed): the 25 "Mira colors" variables and the 10 text styles.

**Added:**
- **Colour:** three tokens for dark surfaces (`surface/night`, `ink/on-dark`, `ink/on-dark-subtle`).
- **Spacing:** one scale, `space/4` to `space/40`.
- **Corners:** `radius/sm` 12, `md` 18, `lg` 24, `xl` 32, `full`.
- **Type:** `Display/2XL` (46px) for the biggest headings and `Label/Caps` for small eyebrow labels.
- **Shadows:** `Shadow/Card`, `Shadow/Float`, `Shadow/Glow`.

**Components** (all built on those variables, so one change updates every screen):

| Group | Components |
|---|---|
| Actions | Button (7 styles), Icon button (3 styles) |
| Forms | Input (default, filled, focused, error), Code box (6-digit sign-in code), Toggle, Chip, Option card |
| Status | Status pill (okay, waiting, late, missed, paused), Day cell, Timeline row, Step progress |
| Content | Hero card (4 tones), Person row, List row, Toggle row, Avatar |
| Navigation | Tab bar (4 active states) |
| Guidance | Speech bubble, Dot (wave, cheer, wave on indigo) |
| Modal | Sheet (the app's bottom sheet) |
| Icons | 20 outline icons, 24px, 2px stroke |

## The screens

Every route in the app has a redesigned screen. Numbers are the order they were designed in; the table groups them by flow.

| Flow | Screens | App routes |
|---|---|---|
| Start | 01 Welcome · 02 Who's using Mira | `index`, `whoUsesMira` |
| Sign in | 13 Sign in · 14 Enter the code · 15 Someone invited me · 16 Not invited (error) | `signIn`, `verifyCode`, `invited` |
| Caregiver setup | 17 Who are you caring for · 03 When to check in · 18 Who should we alert · 19 Send the invite · 20 Lin is connected | `caregiverSetup1`–`3`, `connected`, `connected2` |
| Caregiver app | 04 Home: okay · 05 Home: waiting · 06 Home: missed · 07 History · 08 People · 09 Check in now · 21 Waiting for Lin · 22 Settings · 23 Your profile · 24 Help and support | `caregiverHome`, `caregiverHistory`, `caregiverPeople`, `checkInNow`, `waiting`, `caregiverSetting`, `caregiverProfile`, `helpAndSupport` |
| Self setup | 25 Intro · 26 About you · 27 Daily time · 28 Who we tell · 29 Practice run · 30 All set | `selfSetupindex`, `selfSetup1`–`5` |
| Self app (Ana) | 12 Home · 31 History · 32 My people · 33 Settings · 34 Help | `selfHome`, `selfHistory`, `selfPeople`, `selfSetting`, `selfHelp` |
| Invited | 10 Mo's check-in · 11 Mo's thanks · 35 Mo's settings · 36 You're Ana's backup (Sam) | `invitedHome`, `invitedSetting` |
| Sheets | 37 Pause check-ins · 38 Add someone · 39 Demo controls (each shown over its screen) | bottom sheets |
| Responsive | Home and Mo's check-in at 360 × 780 and 430 × 932 | |

Settings (22, 33) and Help (24) are drawn **full length** and labelled "scrolls", because they're taller than one screen.

Every screen is made of component instances in auto-layout, so the same frame stretches from a small Android phone to a large iPhone without being redrawn.

## What came from each reference

| Reference | What I took | Where it shows up |
|---|---|---|
| **Green "Flow" focus app** | A calm, soft background; one colour-block card for the thing that matters; a mascot with a speech bubble | The lilac-grey ground, the Hero card, Dot's bubble on Welcome |
| **Red "keepsake box" app** | A mascot that talks in every flow; a chunky floating tab bar with a filled active tab; a week shown as a strip | Dot's bubble in Setup and Check in now, the Tab bar, the "This week" card |
| **Keepsake onboarding** | Segmented progress at the top, a round back button, one question per screen, one big button at the bottom | 03 Setup |
| **Grey finance "goals" app** | A floating pill navigation bar; cards with a title on the left, a value on the right and a progress bar under them | The Tab bar, the "Check-in window" card, the week card's header |
| **Colourful "focus buddy" onboarding** | A colour block on top with the mascot, a white rounded sheet below, one highlighted phrase, an arrow in a circle on the main button | 01 Welcome, the "Primary arrow" button |
| **Line-art nutrition onboarding** | One large, friendly control in the middle of an otherwise empty screen | 10 Mo's check-in: the big "I'm okay" circle |
| **Blue weather app with a ghost** | The mascot inside the main status card; a row of days with small status marks | The "Lin is okay" hero with Dot cheering, the calendar and week strip |

## What I deliberately did not take

- **The red-and-black palette.** In Mira, red means "someone needs help". Using it as decoration would make every screen feel like an alarm. Coral is reserved for missed check-ins and "I need help".
- **Tiny text and grey-on-grey.** Several references use 11–12px labels and low contrast. Mira's users are older adults, so nothing is under 14px and body text is 17px.
- **Streaks, levels and badges.** A missed check-in is a safety event, not a lost streak. The week strip reports; it doesn't score.
- **Dense screens.** The references pack in filters, carousels and charts. Mira screens keep one main thing and one main action.

## Design decisions for Mira's users

1. **One main thing per screen.** Home's hero card answers the only question a caregiver has ("Is Lin okay?") before anything else. Its colour changes with the answer: mint, lilac or peach.
2. **Status is colour plus words.** Every pill, day and timeline row says what it means ("Okay today", "Missed"), so it works for colour-blind users and screen readers.
3. **Big targets.** Buttons are 58px tall, chips 46px, icon buttons 48px, and Mo's "I'm okay" is 272px across.
4. **Plain words.** Labels say what happens ("Ask Lin now", "I reached Lin, she's okay"). Dot explains in one short sentence.
5. **Dot does the reassuring.** Dot greets on Welcome, asks the question in setup, and cheers after a check-in. Dot never appears on the missed screen, where the tone should be serious.
6. **The tab bar matches the real app.** The floating pill is the iOS 26 Liquid Glass tab bar the app now uses (`NativeTabs`), so the design and the build agree.
7. **The privacy promise stays visible.** It's on Welcome and on "Who's using Mira", where people decide whether to trust the app.

## Motion (for the build)

The Figma prototype uses a 300ms ease-out Smart Animate between screens. In the app:
- The "I'm okay" halo breathes slowly; a light haptic on press and a success haptic when saved (already built).
- The hero card cross-fades between mint, lilac and peach when the status changes.
- Dot waves once when a screen appears and cheers on the thanks screen.
- All of it respects Reduce Motion.

## What this redesign does not cover yet

- ~~Design only~~: **built in the app (Dec 2026)**. Every route now matches Redesign · Screens; `DESIGN.md` describes the system as built. Two differences: on phones the app keeps the native tab bar (the floating pill is used on the web build), and the add-someone sheet keeps "How will they check in?" which the design leaves out.
- **No dark mode.**
- **Error and loading states** are shown only where they matter most: the "not invited" sign-in error and the filled/error inputs. Offline and loading versions of each screen aren't drawn.
- **Figma note for anyone editing:** a colour linked to a variable can't be partly see-through in Figma, so the dimmed layer behind sheets uses layer opacity, and the 18% white tiles on indigo use plain white instead of a variable.
- The variables have no code names attached, because the app keeps colours as constants in each file rather than as shared tokens.
- On the 360px-wide Home, the last card clears the tab bar by only a few pixels; in the app that content scrolls under the bar.
