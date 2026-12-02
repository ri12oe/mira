# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

One Expo / React Native codebase (Expo SDK 58, Expo Router, React Native 0.88) for iOS and Android. Native tabs follow each OS (Liquid Glass on iOS 26, Material on Android). There is a web build, but it is not a target surface.

## Users

- **Caregivers** (demo: Jordan): an adult child or family member looking after someone. They set Mira up, glance at today's status, and want to hear from Mira only when something is wrong.
- **People checking in for themselves** (demo: Ana): live alone and want someone to know if they miss a day. They tap "I'm okay" once a day.
- **Invited people** (demo: Lin by text, Mo in the app): set up by a caregiver. Lin never opens the app. Mo signs in with the number he was invited on and checks in with one tap for every caregiver at once.
- Many users are older adults or people with disabilities: low vision, shaky hands, little patience for jargon. Backups (demo: Sam) say yes to an invite and are alerted in order.

## Product Purpose

A calm, trustworthy daily check-in. Each day, inside the person's own window and time zone, Mira asks them by text (reply OK), phone call (press 1) or the app (one tap). An answer inside the window is on time. After the window it is late, and with no answer it is missed. At the end of the window Mira sends a gentle reminder. After the extra time (30 minutes by default) it alerts the caregiver, then each backup in order. Success means a daily ritual that takes seconds, and family who trust that silence means "fine".

## Positioning

Mira shares only whether someone checked in, and when. Never messages, never location. The person checking in needs no smartphone (text or call works). One tap counts for every caregiver who set them up.

## Operating Context

- Caregivers use the app briefly, often on the go; most of the product's value is in the alerts it does not have to send.
- Check-in windows in the demo: 7–9 AM, 9–11 AM, 11 AM–1 PM, with 30 minutes of extra time before alerts.
- Class project, shown as a live demo on two phones (caregiver + invited person) with Realtime updates. Not publicly released.

## Capabilities and Constraints

- Three account types: caregiver, self, invited. Caregiver setup is 3 steps. Self setup includes a practice check-in. Check in now (on demand, 15-minute default wait). History by month. People, Settings, Profile, Help. Pause. Delete account.
- Delivery runs in free test mode: texts and calls are recorded, not sent; app pushes are real. The SMS and phone-call wording in `supabase/functions` is fixed.
- Reliability outranks features: an alert that silently fails is the worst bug.
- Light mode only for now (`userInterfaceStyle: "light"`).
- Demo names (Jordan, Lin, Mo, Ana, Sam) and windows are fixed for the demo.

## Brand Commitments

- Name: Mira. Mascot: **Dot**, drawn only by `src/components/dot.tsx` in its existing poses (wave, cheer). It is not redrawn, restyled or given new poses. Alert and missed-check-in screens use icons, not Dot.
- Voice: plain, warm, short sentences; no jargon in errors; grammar holds for "they" ("They check in").
- Design source of truth: Figma file "Mira V3" (`2YDBDMNu9DZ2l3Dx84ZnKY`), one board per route.

## Evidence on Hand

- Demo data: `supabase/seed-demo.sql` (four weeks of history for the demo people). Demo script: `DEMO.md`.
- No real users, testimonials or usage data; none should be invented.

## Product Principles

1. Silence should mean "fine": the daily action takes seconds and Mira stays quiet unless something is missed.
2. Never leave anyone guessing: every state (waiting, sent, failed, paused, nobody to alert) says so in words.
3. Share as little as possible: whether, and when. Nothing else.
4. Built for the least steady hand and the weakest eyes in the family.

## Accessibility & Inclusion

Permanent product rules:
- No text smaller than 14px. Touch targets at least 48px; the main "I'm okay" buttons at least 120px tall.
- Body text contrast at least 4.5:1. Status is never shown by color alone (always a word or an icon).
- Dynamic Type / font scaling without clipping, and the in-app "Bigger text" setting keeps working.
- Respect Reduce Motion. Real accessibility roles and labels on every pressable.
