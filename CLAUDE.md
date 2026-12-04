@AGENTS.md

# Mira — project guide for Claude Code

Mira is a daily check-in app for older and disabled adults. A **caregiver** sets it up for the person they look after (the **taker**, e.g. "Lin"). Every day Mira asks the taker to check in (by text reply, a short phone call where they press 1, or a tap in the app). If they don't, Mira alerts the caregiver, then their backup contacts in order.

The app is **built end to end** for all three account types: **caregivers**, people **checking in for themselves**, and **invited people** ("Someone invited me"), with a Supabase backend (see the build orders below, all done). Delivery runs in **free test mode** (see Backend stack). Mira is a **class project and won't be released to the public** (decision, Nov 2026). The current focus is a **demo of how it works**: see "What's next" at the end.

## How to work with me

- I'm a CS student and I'm building this to learn. **Explain what you're doing and why, step by step**, in plain language. When there's a choice, tell me the options and your recommendation before doing a big change.
- Work in **small steps I can test**: one feature at a time, each ending with "how to try it" (what to run, what to tap, what I should see).
- **Ask before adding a dependency or creating a cloud resource** (a Supabase project, a Twilio number, anything that costs money).
- Never put secrets in the app or in git. Tell me where each secret goes.
- Before saying a task is done: run `npx tsc --noEmit` and `npx expo lint`, and tell me the result. Both are at **0 errors and 0 problems** (Oct 2026); keep it that way. If you touched `src/utils/` or `tests/`, also run `npm test` and `npx tsc --noEmit -p tests` (Dec 2026: 38 unit tests). CI (`.github/workflows/ci.yml`) runs all of these plus every SQL check on each push. If `tsc` complains that a route like `"/selfHome"` isn't assignable, the typed-routes file is stale: run `npx expo start` once to regenerate it.
- For backend changes, run the matching SQL check in `supabase/tests/` (`npx supabase db query --linked -f supabase/tests/<name>.sql`) and add or update a check for anything new. A check that replays a day must replay a **future** day counted from today (e.g. the next Wednesday), not a fixed date: people set up "now" haven't joined yet on a past date, so fixed dates expire (three checks broke this way, fixed Dec 2026).
- Suggest a commit message at the end of each step. Don't push unless I ask.

## Backend stack (decision — change this section if I pick something else)

- **Supabase**: Postgres database, Auth (phone number + SMS code), Row Level Security, Edge Functions (Deno/TypeScript), `pg_cron` for scheduled jobs, Realtime for live updates on the home screen.
- **Twilio**: sending SMS invites and check-in texts, receiving replies (webhook), and the press-1 phone call (Voice + TwiML).
- The app talks to Supabase with `@supabase/supabase-js` (works in Expo Go). Store the session with `expo-secure-store` or `@react-native-async-storage/async-storage`; check the Expo SDK 58 docs for the current recommended setup before installing.
- Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` go in the app (`.env`, gitignored). The Supabase service-role key and all Twilio credentials live **only** in Edge Function secrets.
- Keep backend code in `supabase/` (`supabase/migrations/` for SQL, `supabase/functions/` for Edge Functions), managed with the Supabase CLI.
- **Delivery is in free/test mode** (decision, Oct 2026): US carriers require a registered number to text, which costs money, so Mira doesn't text or call for real yet. Sends are recorded with `test-…` ids. Invites go from the caregiver's own phone and the caregiver confirms the YES in the app (`confirm-invite`, refused once live). Real delivery turns on with the `SMS_MODE=live` Edge Function secret plus Twilio secrets; cheapest real option is voice calls only (no registration).

## The app today (what exists)

Expo SDK 58, Expo Router, React 19 with the React Compiler, TypeScript, Reanimated, react-native-svg. Routes are in `src/app/`; everything else is outside it. The README has the full feature list and setup steps.

**Data**: everything is saved in Supabase. `src/context/caregiver-setup.tsx` (`CaregiverSetupProvider` / `useCaregiverSetup()`, wrapped around the `<Stack>` in `src/app/_layout.tsx`) loads the caregiver and their takers on start and saves through `save_taker` and the `caregivers` table; the screens use its API (`update`, `addPerson`, `updatePerson`, …). Auth state is in `src/context/auth.tsx`; other backend calls live in `src/lib/` (check-ins, invites, push, account, photos, invited) and the hooks in `src/hooks/` (`use-alerts`, `use-invite`, `use-check-in-now`, `use-people-today`, `use-taker-activity`).

Key types (in `caregiver-setup.tsx`):
- `CaregiverSetupData`: the caregiver (`yourFirstName`, `yourPhone`, `yourEmail`, `yourPhotoUri`) plus the **first** taker (`firstName`, `phone`, `method`, `windowStart`, `windowEnd`, `extraMinutes`, `backups`, `paused`, `caregiverRelationship`).
- `Person`: extra takers added later from the home screen (`people[]`), with the same per-taker settings plus `days`.
- `Backup`: `{ id, name, phone, relationship, alertAfter }`, kept in alert order.
- `CheckInMethod = "text" | "call" | "app"`.
- Times are **minutes after midnight** (540 = 9:00 AM). Days are `0 = Monday … 6 = Sunday`. Each taker has an IANA `time_zone`.
- `displayName` falls back to `"they"`; check the grammar of any sentence that uses it ("They check in", not "they checks in").

Screens:

| Who | Routes |
|---|---|
| Everyone | `index` (Welcome), `whoUsesMira`, `signIn`, `verifyCode` |
| Caregiver setup | `caregiverSetup1`–`3`, then `connected` (first person) / `connected2` (someone added later) |
| Caregiver app | tabs in `(caregiver)/`: `caregiverHome`, `caregiverHistory`, `caregiverPeople`, `caregiverSetting`; over the tabs: `caregiverProfile`, `helpAndSupport`, `checkInNow`, `waiting` |
| Self setup | `selfSetupindex` (intro, with Dot), `selfSetup1`–`3`, `selfSetup4` (practice run), `selfSetup5` (you're all set) |
| Self app | tabs in `(self)/`: `selfHome`, `selfHistory`, `selfPeople`, `selfSetting`; over the tabs: `selfHelp` |
| Invited person | `invited`, `invitedHome`, `invitedSetting` |

Backend: `supabase/migrations/` (schema, Row Level Security on every table, `security definer` functions with a fixed `search_path`, the scheduler), `supabase/functions/` (`send-invite`, `confirm-invite`, `deliver-sends`, `twilio-inbound`, `twilio-voice`, `twilio-status`, `delete-account`; shared code in `_shared/`), `supabase/tests/` (SQL checks).

## How Mira should behave (the rules the backend must follow)

1. **Invite**: after Step 3, text the taker the invite (`TEXT TO <phone>`). The taker replies **YES** to join. No app install for the taker. The text is sent as `Mira: <caregiver's message> Reply YES to start, or STOP to opt out.` (carriers require the sender name and opt-out; Twilio handles STOP). Limits: at most 3 invites per taker and 10 per caregiver per day.
2. **Daily check-in**, on each selected day, in the taker's **own time zone** (store an IANA zone per taker, e.g. `America/Indianapolis`; don't assume the caregiver's):
   - At window start, ask: a text ("Reply OK"), a call (press 1), or an in-app prompt, depending on `method`.
   - A reply/press/tap inside the window is **on time**; after the window but before alerts is **late**; no response is **missed**.
   - At window end with no check-in: send the taker a **gentle reminder**.
   - At window end + `extraMinutes` (default 30): **alert the caregiver** (text and call), then each backup in order after their own `alertAfter` delay.
   - A check-in at any point stops the escalation.
3. **Pause**: a paused taker gets no check-ins and nobody is alerted.
4. **Check in now** (on demand): send immediately by the chosen method; if no reply in **15 minutes**, alert **only the caregiver** (not backups). Those are the defaults; the Check in now screen lets the caregiver change the wait and add people to alert **for that one check-in** (kept on the check-in as `alert_contacts`). One open at a time per person, at most 10 a day.
5. **Privacy**: Mira only shares *whether* a check-in happened and when. Never message contents or location. (This promise is shown on the Who is using Mira screen.)
6. **Reliability matters more than features**: an alert that silently fails is the worst bug. Every send/alert should be logged with its status, and the scheduler must be safe to run twice (no double alerts).

## Caregiver backend — build order (all done, Oct 2026)

Kept as a record of how it was built:

1. **Setup**: Supabase project, CLI, `supabase/` folder, `.env` with the two public keys, a `src/lib/supabase.ts` client. Show me it connects.
2. **Sign in** for caregivers with phone + SMS code (Welcome "I already have an account", and the end of onboarding). Session persists across restarts.
3. **Database schema + RLS**: caregivers, takers, backups, invites, check-ins (one row per taker per scheduled day), alerts/sends log. A caregiver can only read and write their own rows. Explain each table to me.
4. **Save setup**: steps 1–3 write to the database; the context loads it on start. Keep the context's API (`update`, `addPerson`, `updatePerson`, …) so the screens barely change.
5. **Invite SMS + YES reply**: an Edge Function sends the invite through Twilio; an inbound-SMS webhook (verify Twilio's signature) marks the taker as joined; the Connected screen waits for it (Realtime).
6. **Scheduler**: `pg_cron` runs every minute and calls an Edge Function that sends due check-ins, reminders and alerts. Write it so running it twice can't double-send.
7. **Replies**: inbound SMS ("OK"/"YES") and the voice press-1 webhook record the check-in.
8. **Home and History** read real data; remove the fake generator.
9. **Check in now** + the Waiting screen.
10. **Push notifications** for the caregiver (needs a development build, not Expo Go; check the current Expo docs).

## Self flow ("I'm checking in") — backend build order

The self screens exist (`selfSetup*`, `selfHome`, `selfHistory`, `selfPeople`, `selfSetting`, `selfHelp`) but keep everything on the phone, so a missed check-in alerts nobody. Decisions (Oct 2026):
- A self user has a normal account and is **their own taker** (`takers.is_self`, at most one per account). Their phone is their verified sign-in number; they're active straight away (no invite).
- Escalation for a self user has **no caregiver step**: missed → their backups in order, each after their own delay. Backups must **say YES to an invite** before they're alerted.
- Check-ins run even if no backup has said yes yet; Home warns "Nobody will be alerted until a backup says yes".
- Self users check in with the **Mira app only** (push prompt + tap), which is real even in free mode.
- Start fresh on the server (don't import the on-phone `mira.selfCheckIns`). One account type per person for now.

Steps, one at a time:
1. **Schema**: `takers.is_self`, `backups.confirmed_at` (only the server sets it), `invites.backup_id`; tests.
2. **Sign-in**: self setup ends with the phone code; "I already have an account" routes self users to `selfHome`.
3. **Save setup** through the context / `save_taker`.
4. **Backup invites** (free mode: caregiver-style manual confirm); replace `mira.selfConfirmedBackups`.
5. **Scheduler**: push prompt/reminder to their own phone; missed → confirmed backups; all-clear.
6. **Check in**: `check_in_myself()`; History from the server; remove `mira.selfCheckIns`.
7. **Push**: permission during setup; tapping a reminder opens the check-in.
8. **Privacy / delete account** checks.

All 8 are done (Oct 2026), plus "Reminder sound" per phone (`push_tokens.reminder_sound`).

## Invited person ("Someone invited me") — build order

Someone a caregiver set up (e.g. Lin) can use the Mira app to check in, instead of only texts/calls. Design: the **CheckIn** and **CheckInDone** artboards on the canvas (`SelfIntro` → "Someone invited me" → `CheckIn`). Decisions (Oct 2026):
- They sign in with **the phone number they were invited on** + the SMS code. **Signing in counts as their YES**: the code proves they own the number, the same proof as a YES text. A number nobody invited gets a plain "We don't have an invite for this number".
- It's a third account type: an account with **no takers of its own** whose verified phone matches one or more takers' phone. One tap checks in **for every caregiver** who set them up with that number ("Tap once to let Jordan and Maya know").
- They see only what they need: their own day, their window, and the first names (and, for "Call Jordan" / "I need help", the phone numbers) of the caregivers who set them up. Never the caregivers' other people, backups or history. Everything goes through `security definer` functions keyed on the caller's verified phone; no table access.
- **Backups too** (decision B): a self user's backup who taps "Someone invited me" and signs in with the invited number is **confirmed** the same way (their YES), and sees "You're Ana's backup ✓". `join_as_invited()` returns `{ checks_in_for, backup_for }`. A caregiver's backups have no invite, so they get "We don't have an invite".
- Asking them: if their caregiver chose **Mira app** for them, the prompt and reminder are pushes to *their* phone (today they're only logged). If the caregiver chose text or call, that stays the way they're asked; a tap in the app still counts.

Steps, one at a time:
1. **Server**: `join_as_invited()` (accepts the pending invite(s) for the caller's number), `my_invited_day()` (today's check-in(s), window, caregivers' names/numbers), `check_in_as_invited()` (records for every taker with the caller's number, server clock); tests.
2. **Sign-in and routing**: "Someone invited me" → phone → code (creates the account) → join → their Home (CheckIn); "I already have an account" routes invited people there too; their own protected screens.
3. **CheckIn screen** from the design: I'm okay → Thanks (CheckInDone), Call [caregiver], I need help; live status; no flash.
4. **Push**: prompts/reminders for "Mira app" takers go to the invited person's phone(s); turn on reminders; tapping opens the check-in.
5. **Settings-lite, privacy and delete**: sign out, delete account (their own account only; the caregiver's setup stays), privacy tests.

All 5 are done (Oct 2026). Push (step 4): `invited_push_targets(send)` finds her own sign-ins; two caregivers asking at once buzz her phone once; not signed in anywhere is logged as **failed**, not sent. Delete (step 5): only her own sign-in and phones go; caregivers who chose "Mira app" for her get a push (`invited_leaving`) to switch her to text or call. Settings is `invitedSetting` (her check-ins read-only).

## What's next (a demo of how Mira works)

Mira won't be released, so there's no app store, carrier registration (A2P 10DLC), real texting, legal pages or real-family testing. Delivery stays in **free test mode**. The goal is a demo that shows the whole flow reliably, including a missed check-in escalating, in a few minutes.

Do these in order, one at a time, and confirm with me before moving on:

1. **Cleanup** (done Oct 2026): README and this file updated; Mira icon, Android icons, splash (`#F5F4FA`) and favicon; app name "Mira"; iOS `bundleIdentifier` `com.rios0.mira`; Expo template images and `scripts/reset-project.js` removed; `userInterfaceStyle: "light"` because there's no dark mode yet. Stray `mira-cleanup.patch` removed (Nov 2026).
2. **Demo data** (done Nov 2026): `supabase/seed-demo.sql` resets a demo caregiver (Jordan) with takers (e.g. Lin on text, Mo on the Mira app), a backup (Sam) and a few weeks of history, so one command gives a clean demo. Demo people: Jordan +1 312 555 0101 (caregiver), Lin 0102 (text), Mo 0103 (app, invited account), Sam 0104 (backup), Ana 0105 (self); check: `supabase/tests/seed-demo-check.sql`.
3. **Demo sign-in** (done Nov 2026): Supabase test phone numbers with fixed codes (dashboard → Auth → Phone), so sign-in never waits on a real text. Which number is who is in the README's Demo section (no real codes in git). Signing in as Jordan with a test code works with the seeded accounts.
4. **Demo controls** (done Nov 2026): a sheet only demo accounts see, with "Start the day", "Skip to window end" (reminder), "Skip to alert" (caregiver alert), "Skip to backups", "Pretend Lin texted OK". **Server done (Nov 2026)** in `20261109120000_demo_controls.sql`: `is_demo_account()`, `demo_advance(taker, 'start' | 'window_end' | 'alert' | 'backups')`, `demo_reply(taker)`; check `supabase/tests/demo-controls-check.sql`. Design decision: it never fakes the clock (a fake `p_now` would affect everyone and make sends due in the future); it slides today's check-in for that one demo person earlier, then runs a normal scheduler tick and calls `deliver-sends`. Only accounts in `demo_accounts` (filled by the seed: Jordan, Ana), only for their own people. App side (typed by hand): `src/lib/demo.ts`, `src/hooks/use-demo-account.ts`, `src/components/demo-sheet.tsx`, and a Demo button next to the bell (`caregiverHome`) or Dot (`selfHome`). Tested on phones. For app code, give me the code in chat to type in myself rather than editing the files.
5. **Demo script and backup video** (script written Nov 2026: `DEMO.md`; diagram page: https://claude.ai/artifact/YKM1a1SQAoRyD9Z7HiCyDk; still to do: rehearse, record the video): two phones side by side (caregiver + invited person) showing the live update through Realtime; a 2–3 minute screen recording in case the Wi-Fi fails; optionally a one-page "How Mira works" diagram (app → Supabase → `pg_cron` → `deliver-sends` → push/Twilio).
6. **Learning extras** (optional): ~~GitHub Actions running `tsc`, lint and the SQL checks against a local `supabase start`; tests for `src/utils/`~~ (done Dec 2026: `.github/workflows/ci.yml`, `tests/unit/`, `supabase/tests/run-all.sh`); a reply to HELP texts; split the biggest screens (`caregiverHome.tsx` is 1,100+ lines) and share components between the caregiver and self screens, which nearly mirror each other.

## Code conventions in this repo

- **Files**: screens in `src/app/` are camelCase (`caregiverSetup2.tsx`) and must have a default export. Components are kebab-case in `src/components/` (`bottom-sheet.tsx`), icons in `src/components/icons/`, hooks in `src/hooks/`, helpers in `src/utils/`. Put backend client code in `src/lib/` (or `src/services/`), never in `src/app/`.
- **Imports** use the `@/` alias for `src/`.
- **Text** uses `AppText` from `@/components/app-test`. Fonts: `FontFamily.*` is Bricolage Grotesque (headings), `FigtreeFont.*` is Figtree (body). Set the font family instead of `fontWeight`.
- **Colours and shadows** come from `src/constants/theme.ts`: `Colors.*` (ink `#15163A`, slate `#54566E`, indigo `#4338CA`, canvas `#F5F4FA`, border `#E6E4EF`, lilac `#E7E4FB`, mint `#DDF3EE`, sun `#FFE8DB`, …) and `Shadows.card` / `float` / `glow`. No hex values in screens. Older files still alias them at the top (`const INK = Colors.ink`).
- **Shared redesign components** (Dec 2026), use them instead of new one-offs: `PrimaryButton` / `SecondaryButton` (pills), `BackButton` / `CloseButton` (round), `TextField`, `OptionCard`, `Hero` (`hero-card.tsx`), `StatusPill`, `SettingsSection` / `SettingsRow` / `SettingsSwitch` (`settings-rows.tsx`), `FaqRow`, `DotSays` / `SpeechBubble`. Section titles are uppercase slate Figtree ExtraBold 14. `DESIGN.md` has the full system.
- **Hooks** must be called inside components, never at the top of a file.
- **Lint rules that bite (React Compiler)**: don't read `ref.current` during render (so no `useRef(new Animated.Value(0)).current`; use `useState(() => new Animated.Value(0))`), and don't call `setState` directly inside `useEffect`.
- **Animations**: shared helpers are in `src/hooks/use-entrance.ts` (`useEntrance`, `useLoop`, `useReduceMotion`, `EASE_OUT`, `EASE_POP`) and `src/components/rise.tsx`. Respect Reduce motion.
- **Bottom sheets** use `src/components/bottom-sheet.tsx` (slide up, fade, drag down to close).
- **Tabs** are native (`NativeTabs` from `expo-router/native-tabs`): Liquid Glass on iOS 26, Material on Android. The web build uses `_layout.web.tsx` with the floating pill bar in `web-tab-bar.tsx`. Each set is a route group with its own `_layout.tsx`: `(caregiver)/` and `(self)/`. Group folders don't change URLs (`/caregiverHome` still works). Tab screens use `<SafeAreaView edges={["top", "left", "right"]}>` and a small `paddingBottom`, because iOS insets the first ScrollView under the glass bar. Keep `minimizeBehavior="never"` so the bar never hides.
- **Every `Stack.Protected` in `src/app/_layout.tsx` needs `redirectTo={home}`.** Without it, a blocked screen redirects to the first allowed route, and for a group that builds `/(caregiver)`, which is "Unmatched Route" (Nov 2026). Any new protected block or group gets it too.
- **Accessibility**: real `accessibilityRole` / `accessibilityLabel` on pressables, touch targets at least 44px, **text at least 14px** (Nov 2026: nothing smaller is left). The users are older adults: clear words, big targets, no jargon in error messages.
- Don't create or edit `ios/` or `android/` by hand.

## Design reference

The approved designs are on the **Mira Redesign** canvas (https://claude.ai/artifact/7PRMA3m14eWJGUSdvNhUKj) and in Figma (file key `5MBkExqpjvKxLTUF6rk4Gg`). Match the **Redesign · Screens** page for any new screen, loading, error or "waiting for reply" state.

**The redesign is built (Dec 2026).** The Figma file has **Redesign · Design system** (variables, text and shadow styles, components) and **Redesign · Screens** (all 39 screens: every route plus states and sheets, a clickable prototype with six flows). Direction: "Evolve Mira" (same palette, fonts and Dot; white cards with soft shadows, indigo pill buttons, coloured hero cards, Dot with speech bubbles). Every screen in the app now matches **Redesign · Screens**; that page is the reference for new screens and states, and the old "Mira screens" page is history. Ignore the separate "Mira V3" Figma file. `DESIGN.md` describes the system as built; `REDESIGN.md` has the reasoning. On phones the app keeps the native tab bar (the design's floating pill is used on the web build only).