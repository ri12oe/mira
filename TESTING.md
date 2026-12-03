# Full test of Mira, from an empty database

A step-by-step check of every account type and the main rules, starting from
no accounts at all. It takes about 45–60 minutes. Tick each box as you go; if
something doesn't match **You should see**, write down the step number.

For the 4-minute class demo on seeded data, use [DEMO.md](DEMO.md) instead.

## Who you'll be

All numbers are fictional test numbers (Supabase dashboard → Authentication →
Phone → Test Phone Numbers). No real texts are sent; the code is always the same.

| Number | Plays | Account type | Signs in with |
|---|---|---|---|
| +1 312 555 0101 | **Jordan** | Caregiver for Lin and Mo | Get started → I'm looking after someone |
| +1 312 555 0102 | **Lin** | Jordan's mom, asked **by text** | Someone invited me |
| +1 312 555 0103 | **Mo** | Jordan's dad, asked **in the Mira app** | Someone invited me |
| +1 312 555 0104 | **Sam** | Ana's backup | Someone invited me |
| +1 312 555 0105 | **Ana** | Checks in for herself | Get started → I'm checking in for myself |

**Phones:** two phones is best (A = Jordan or Ana, B = Mo, Lin or Sam). With one
phone, sign out and in again between parts (Settings → Sign out).

---

## 0. Before you start

- [ ] 0.1 Both phones have the **development build** (not Expo Go). Push notifications only work in a development build.
- [ ] 0.2 Test codes haven't expired (Supabase → Authentication → Phone → "Test OTPs valid until").
- [ ] 0.3 The database is empty. If you've tested before, ask for a reset or delete the accounts on the demo numbers (see "Reset after testing").
- [ ] 0.4 On both phones: if Mira still shows an old Home, go to Settings → **Sign out**. You should land on Welcome.
- [ ] 0.5 Do Not Disturb off, volume up, notifications for Mira allowed.

---

## Part A. Caregiver sign-up (phone A, Jordan)

| # | Do | You should see |
|---|---|---|
| A1 | Open Mira | Welcome: Dot says "Hi, I'm Dot!", the privacy line "Only whether they checked in, and when." |
| A2 | Tap **Get started** | "Who's using Mira" with three cards; "I'm looking after someone" is chosen already |
| A3 | Choose **I'm looking after someone** → **Continue** | Setup step 1: "First, who will I be checking on?" |
| A4 | Tap **Continue** with empty fields | Errors under the fields, in words |
| A5 | Your first name **Jordan**, your phone **(312) 555-0101**, their name **Lin**, their phone **(312) 555-0102** → **Continue** | Step 2: "I'll ask at the same time each day." |
| A6 | Pick **How Lin checks in: Text**, keep a morning window, all days → **Continue** | Step 3: "If a check-in is missed, I'll let people know." |
| A7 | Open **Wait before alerting you**, pick a time → **Save** | The sheet closes, the new wait shows |
| A8 | Add a backup (any name/number that **isn't** a demo number), then finish | The phone sign-in step asks for your number |
| A9 | Enter the test code | The invite screen: "Send it from your phone" with **Open Messages** |
| A10 | Tap **Open Messages** | Your Messages app opens with the invite, starting "Mira: … Reply YES to start, or STOP to opt out." (**Don't send it**; the number is fake.) Come back to Mira. |
| A11 | Tap **Lin replied YES** | "Lin is connected" screen → **Go to my dashboard** |
| A12 | | Caregiver Home: "Good morning/afternoon, Jordan", a **Lin** chip, the hero card for today |

**Now give Jordan the Demo button** (run on the laptop, then close and reopen Mira):

```powershell
npx supabase db query --linked -f supabase/demo-accounts.sql
```

- [ ] A13 Home now shows a **Demo** button next to the bell.

## Part B. Add Mo, who uses the Mira app (phone A)

| # | Do | You should see |
|---|---|---|
| B1 | Home → **+** next to the chips | "Look after someone else" sheet |
| B2 | First name **Mo**, phone **(312) 555-0103**, method **Mira app** → next | When-to-check-in step |
| B3 | Choose a window and days → next → who we alert → **Send invite to Mo** | The invite waiting screen for Mo |
| B4 | **Don't** confirm on Jordan's phone; go to Part C | |

## Part C. The invited person (phone B, Mo)

| # | Do | You should see |
|---|---|---|
| C1 | Phone B: Welcome → **Get started** → **Someone invited me** | Phone number screen |
| C2 | Try a number nobody invited, e.g. **(312) 555-0199**, and its code if you have one | "We don't have an invite for this number." (skip if 0199 has no test code) |
| C3 | Enter **(312) 555-0103** and the code | Mo's check-in: big peach **I'm okay** button, "Open until …" |
| C4 | Phone A, without touching anything | Mo's invite screen moves on to connected (signing in counted as his YES). On Home, Mo's chip appears |
| C5 | Phone B: tap the **gear** | Mo's Settings: "Jordan asks you · In this app", "Your time", Reminders, Bigger text, Sign out, Delete my account |
| C6 | Turn on **Reminders** and allow notifications | Reminders reads **On** |
| C7 | Turn on **Bigger text**, go back | All text is larger; turn it off again |

## Part D. A good day, live on both phones

| # | Do | You should see |
|---|---|---|
| D1 | Phone A: select **Mo** → **Demo** → **Start the day** | The row turns mint with a check |
| D2 | Phone B | Within a few seconds a notification: "Time to check in…" (if not, wait up to 60 s) |
| D3 | Phone B: tap the notification, then **I'm okay** | "Thanks, Mo!" with Dot cheering, and the next check-in |
| D4 | Phone A, without refreshing | Mo's hero card turns mint: Mo is okay today |
| D5 | Phone A: **History** tab | Today shows Mo checked in on time |

## Part E. A missed day and the alerts

| # | Do | You should see |
|---|---|---|
| E1 | Phone A: bell → turn on alerts (bell turns orange) | |
| E2 | Phone A: Mo → **Demo** → **Start the day** (resets today). Phone B buzzes; **don't tap it** | Mo's card: lilac, waiting |
| E3 | Demo → **Skip to the end of the window** | Phone B: a gentle reminder notification |
| E4 | Demo → **Skip to the alert** | Phone A buzzes: Mo hasn't checked in. Mo's card turns peach, missed, with a timeline: asked → reminded → you were alerted |
| E5 | Phone B: open Mira → **I'm okay** | Phone A buzzes: Mo checked in. Card shows okay, marked **late**. The alerts stop |
| E6 | Lin → **Demo** → **Start the day** → **Skip to the backups** | Lin's timeline lists Jordan, then the backup, in order. Texting is off, so the backup's line says so honestly |
| E7 | Demo → **Pretend Lin texted OK** | Lin is okay; anyone alerted gets an all clear |

## Part F. Check in now (phone A)

| # | Do | You should see |
|---|---|---|
| F1 | Select Mo → **Check in now** | "How should I ask Mo?" with Text / Call / App, "Alert me after", "Who gets alerted" |
| F2 | Pick **App**, keep 15 minutes → **Ask Mo now** | The Waiting screen with a countdown ring |
| F3 | Phone B: tap **I'm okay** | Phone A: the ring turns mint, Mo is okay |
| F4 | Check in now again → **Cancel** on the Waiting screen | Back on Home, nothing pending |

## Part G. Caregiver settings and people (phone A)

| # | Do | You should see |
|---|---|---|
| G1 | **People** tab | Lin and Mo with their status, the backup in alert order |
| G2 | **Settings** → person chips → **Lin** → change the check-in window → **Save** | The new window shows |
| G3 | Turn on **Pause check-ins** | A sheet: "Pause check-ins for Lin?" → **Not now** leaves it off |
| G4 | Turn it on again → **Pause check-ins** | Paused; Home shows Lin's paused card; Demo → Start the day says check-ins are paused |
| G5 | Turn pause off | Instant, no question |
| G6 | Your profile: change your email → **Save changes** | Saved; the phone can't be edited |
| G7 | **Help and support** | Questions open and close; "Call us" says coming soon |

## Part H. Lin by text, then in the app (phone B)

| # | Do | You should see |
|---|---|---|
| H1 | Phone B: Mo's Settings → **Sign out** | Welcome |
| H2 | **Someone invited me** → **(312) 555-0102** | Lin's check-in screen. Her caregiver chose text, so the app is an extra way in; a tap still counts |
| H3 | Phone A: Lin → Demo → **Start the day**; phone B: **I'm okay** | Lin is okay on phone A |
| H4 | Phone B: Settings → Sign out | Welcome |

## Part I. Checking in for yourself (Ana) and her backup (Sam)

Use phone A after signing Jordan out (Settings → **Sign out**), or a third phone.

| # | Do | You should see |
|---|---|---|
| I1 | **Get started** → **I'm checking in for myself** → **Continue** | Dot's intro with three steps → **Let's start** |
| I2 | Name **Ana**, phone **(312) 555-0105** → continue | "How you check in": Mira app (already chosen) |
| I3 | Pick a time → continue | Who we tell |
| I4 | Continue with nobody added | An error asking you to add someone |
| I5 | Add **Sam**, **(312) 555-0104** → continue | The practice run with a peach **I'm okay** button |
| I6 | Tap **I'm okay**, sign in with the code | "You're all set" → **Go to my home** |
| I7 | | Ana's Home with a warning: nobody will be alerted until a backup says yes |
| I8 | Run `supabase/demo-accounts.sql` again, reopen Mira | Ana has the **Demo** button |
| I9 | Phone B: **Someone invited me** → **(312) 555-0104** | "You're Ana's backup ✓" |
| I10 | Ana's phone: **My people** | Sam shows **Said yes**; the Home warning is gone |
| I11 | Ana: Demo → **Start the day** → tap **I'm okay** | Mint "You're checked in" card |
| I12 | Ana: Demo → Start the day → **Skip to the alert** → **Skip to the backups** | Today counts as missed; Sam is the one alerted (no caregiver step for Ana) |
| I13 | Ana: Settings → **Take a break** on | Home: "You're taking a break"; turn it off again |
| I14 | Ana: **Help** | "Call Sam" card and the questions |

## Part J. Privacy and deleting an account

| # | Do | You should see |
|---|---|---|
| J1 | Phone B as Sam or Mo: look around | Only their own day, first names and phone numbers of who set them up. No history of others, no backups |
| J2 | Sign in as Mo → Settings → **Delete my account** | A sheet listing what happens, then a second "Are you sure?" |
| J3 | Confirm both | Back on Welcome. Jordan's phone: Mo is still set up (only Mo's own sign-in went), and Jordan gets a notice to switch Mo to text or call |
| J4 | Mo signs in again with **Someone invited me** | Works again: his check-ins are still there |

## Part K. Things that should fail politely

- [ ] K1 Turn on airplane mode and tap **I'm okay**: a plain "We couldn't reach Mira…" message, nothing crashes. Turn it back off and try again: it works.
- [ ] K2 Enter a wrong sign-in code: a clear error and **Try again**.
- [ ] K3 Pause Lin, then try **Check in now** for her: "Check-ins for Lin are paused. Resume them in Settings first." Turn the pause off again.
- [ ] K4 Turn on **Bigger text** and visit every tab: nothing is cut off.
- [ ] K5 Turn on the phone's **Reduce Motion**: screens fade instead of sliding or bouncing.

## Before you submit

On the laptop, from the project folder:

```powershell
npx tsc --noEmit
```

```powershell
npx expo lint
```

Both should finish with no errors. Then run the backend checks, for example:

```powershell
npx supabase db query --linked -f supabase/tests/security-check.sql
```

## Reset after testing

- **Back to the demo data** (for DEMO.md): first delete the accounts you created on the demo numbers (ask Claude, or Supabase dashboard → Authentication → Users → delete 0101–0105), then:

  ```powershell
  npx supabase db query --linked -f supabase/seed-demo.sql
  ```

- Don't run the seed while a freshly signed-up account uses a demo number: it would fail, because the number is already taken.
