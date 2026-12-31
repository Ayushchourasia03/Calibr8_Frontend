# UI / UX and accessibility audit

Audit date: 2026-12-31 · **Target:** laptop screens, 1280–1920 px. Phone layouts are out of scope; see the appendix in BUGS_AND_FUNCTIONAL_ISSUES.md.

**Written for:** the frontend developer who will fix these issues.

## 1. How to use this document

**Sections:**

| Section | What it gives you |
|---|---|
| §2 | The reasons a student is most likely to give up on Calibr8, ranked. Fix these first. |
| §3 | Every place where the product promises something on one screen and then breaks that promise on another (the "discontinuities"). |
| §4 | The full walk-through, in the order a real student meets the product: first visit, sign-up, first day, finding a problem, solving it, learning, coming back. |
| §5–§6 | Visual design and accessibility. |
| §7 | Performance rules every fix must respect (§7.0), then **every page (37 routes, with their tabs and sections) and every modal or dialog (26 live, 1 dead, 2 native), one by one**, each with its problems and fix. New findings UX-025 to UX-037, UI-005 and A11Y-004 are in §7.4. |
| §8–§9 | The design system to build towards, and a suggested order of work. |

**How each finding is laid out:**
- **Problem:** what the user actually experiences.
- **Why it matters:** why that makes them leave or lose trust.
- **Fix:** concrete steps, with the files to change.
- **Verification:** how to check it is done.

**Evidence:**
- Screenshot paths are relative to `screenshots/`.
- Screenshots **without** `real/` use **mock data**: names, numbers and leaderboard order there are fake and are not judged. Only layout, flow and copy are.
- `laptop/` holds the four laptop sizes: 1280×720, 1366×768, 1536×864 and 1920×1080.

**Status labels:**
- **CR:** seen in the browser.
- **CS:** found in the code.
- **NV:** needs checking.

**Related findings elsewhere.** These are bugs, but they hurt the UX just as much, so they appear in the journey below by reference:

| ID | Problem |
|---|---|
| BUG-001 | Wrong problem's code after navigating between problems |
| BUG-008 | Guest code lost |
| BUG-019 | Random starting language or empty editor |
| BUG-020 | Assessment answers not saved |
| BUG-002 | Outage logs users out |

## 2. The reasons a student will quit, ranked

| # | What the student hits | Finding | Effort |
|---|---|---|---|
| 1 | Opens a problem from inside the app and sees the previous problem's code; Run judges the old problem | BUG-001 | S |
| 2 | Writes code as a guest, presses Run, is sent to a sign-up form, and the code is gone | UX-008, BUG-008 | S–M |
| 3 | Notices that a number or result is made up (dry run trace, SQL "match", fake profile, readiness %) and stops trusting every number | UX-001, UX-002, UX-003, ARCH-001 | M |
| 4 | Lands on the home page and finds no button that says "start" in the hero; has to find a small button in the corner | UX-012 | S |
| 5 | Can't tell where to go: Today, Solve, Daily, Problems, Library, Prep Hub, Tracks, Study, Practice and Algorithms all overlap | UX-015, UX-016 | M |
| 6 | The editor opens empty, or in a language they don't use | BUG-019 | S |
| 7 | On a 1280×720 laptop, the editor shows about 12 lines while a floating button covers the test output | UX-010, UX-005 | M |
| 8 | Solves a problem, presses "Next problem", and lands back on the full list; momentum is lost | UX-017 | S |
| 9 | Opens Hints and finds "no hints" on every problem, although the home page promised a hint ladder | UX-018 | S |
| 10 | Session expires, and they are shown "Create your account" instead of Log in; no way to reset a password | UX-007 | S + backend |
| 11 | Wants to log out and can't find it (Profile → Edit profile → bottom of Settings) | UX-015 | S |
| 12 | Accidentally leaves the Solve page or the assessment and loses their work without any warning | UX-019, BUG-020 | S |
| 13 | Follows the Library roadmap and finds Hashing, Sliding window, Binary search and 6 other topics "being written", although the problems exist | UX-027 | S |
| 14 | Watches a lesson or practises and meets content from another topic (wrong breadcrumb, wrong video, "think of the A in ACID") | UX-025 | S |

## 3. Discontinuity map: where a promise is broken

| Where the promise is made | What is promised | What actually happens | Finding |
|---|---|---|---|
| Landing hero: "No sign-up to look around" | Try before signing up | There is no link to try anything; Run requires sign-up and loses the code | UX-012, UX-008 |
| Landing "Two modes": "Hint ladder: nudge, idea, approach" | Hints on every problem | In real mode the Hints tab is always empty (`hints: []`) | UX-018 |
| Landing "Two modes" and the strict page: "1.5× points", "Verified", "timer running on the server" | Strict solves score more and are checked | The server never learns a solve was strict | UX-004 |
| Dry run page: "Built from a real execution trace" | Your code, step by step | A canned trace of a different program | UX-001 |
| Sign-up: "You will get your first question in under a minute" | Fast start | Onboarding, then a Today page full of stats, before the first question | UX-006 |
| Toolbar: "Draft autosaves" | Work is safe | Not true for guests, strict mode or the assessment | BUG-008, BUG-009, BUG-020 |
| Assessment: "Answers save automatically" | Safe to reload | Reload wipes answers and restarts the 90-minute timer | BUG-020 |
| Strict consent: "Turn on an accommodation in Settings" | An accommodation setting | Settings has no such option | UX-004 |
| Privacy page: "export your data from Settings" | Data export | No export exists | UX-011 |
| Accepted panel: "Next problem" | The next problem | The problem list | UX-017 |
| Landing (dark, glowing) → app (light, flat) | One product | Feels like switching to a different site at sign-in | UX-009 |
| Library / Prep Hub / Tracks | One place to prepare | Seven overlapping sections with duplicate entries | UX-016 |
| Video, algorithm and practice pages | Content about this topic | Breadcrumb always "Sliding window"; every algorithm links the binary-search video; every wrong fill-in-the-blank answer says "think of the A in ACID" | UX-025 |
| Strict quick check: "Explain one line of your own code" | A check on your code | Always the same line from one problem (unreachable in real mode today) | UX-026 |
| Prep plan cards: "39 questions" | A plan you can work through here | Most items are "Not added yet" | UX-029 |
| Library roadmap topics vs the Problems list | Problems for this topic | 9 of 16 topics say "being written" while the list has their problems | UX-027 |
| Error screens | Help to recover | "Check that the backend is running" | UX-034 |

---

## 4. Journey audit

### Stage 1: First visit (landing page)

### UX-012: The landing hero has no "start" button
- **Severity:** High · **Status:** CR (`02-landing-desktop.png`) and CS
- **Classification:** Confirmed (runtime)
- **Location:**
  - [LandingPage.jsx:156-182](../../src/features/landing/LandingPage.jsx#L156-L182): the hero contains a headline, a paragraph, three tick-marks, and an "Explore how it works" scroll link. There is no button.
  - The only way in is the small "Get started" button in the header ([SiteLayout.jsx:56](../../src/components/layout/SiteLayout.jsx#L56)).
  - The page ends with the "Find your rank" section and the footer. There is no closing call to action.
- **Problem:**
  - A visitor reads "Get better quietly" and looks for what to click. The hero offers only a scroll arrow.
  - The tick-mark "No sign-up to look around" promises a free look, but nothing links to one.
  - After about 6,000 px of content there is still no button at the end.
- **Why it matters:** Most landing visitors decide within seconds. A hero without a primary action loses people who were ready to try. It is the cheapest conversion fix in the product.
- **Fix:**
  1. In the hero, add a primary button **"Try today's question"**. It goes to `/problems` with the daily problem open, or straight to `/solve/<daily-id>` for guests.
  2. Add a secondary ghost button **"Create free account"** that goes to `/auth?mode=signup`.
  3. Keep "Explore how it works" as a text link below them.
  4. Repeat the two buttons in a slim closing band after the ranks section ("Your first question takes 2 minutes").
  5. Track clicks on both, if analytics exist.
- **Verification:** At 1280×720 a primary button is visible in the hero without scrolling, and one is visible again at the bottom of the page.

### UX-013: The landing page is long, dark and dense, and the main message is buried
- **Severity:** Medium · **Status:** CR (`02-landing-desktop.png`, `mock2/M-landing-scroll-1440.png`)
- **Classification:** Confirmed; design recommendation
- **Location:** [LandingPage.jsx](../../src/features/landing/LandingPage.jsx) and [LandingParts.jsx](../../src/features/landing/LandingParts.jsx). The page has 8 sections: hero, topic ticker, how it works, 9-card features grid, scoring, modes (plus a comparison table), concept video, "what bothers you elsewhere", and ranks.
- **Problem:**
  - About 6,000 px tall at 1440 width.
  - Most body copy is 12–13 px grey on near-black, and many cards repeat the same claims: daily question, tiers, strict.
  - Heavy glows and coloured borders (the strict card has an orange-to-violet glow) pull the eye away from the text.
  - On first visit an intro splash animation plays before anything else (PERF-004).
- **Why it matters:** Visitors scan rather than read. When everything is emphasised, nothing is, and the page looks like a template, which lowers trust.
- **Fix:**
  1. Cut the page to 5 blocks:
     - hero with CTA (UX-012)
     - "How it works" in 3 steps
     - "Judged on brute / better / optimal" with the existing example card
     - relaxed vs strict, presented honestly (UX-004)
     - closing CTA
  2. Move the features grid and "what bothers you elsewhere" to a separate `/about` page, or drop them.
  3. Use body text at 16 px and `--muted` colour.
  4. Remove the coloured glows (UI-001).
  5. Drop the intro splash, or show it only when the visitor clicks "Watch the 20-second tour".
- **Verification:** The page is under 3,500 px at 1440 width. Throttled LCP is under 2.5 s (PERF-004). Body text is at least 15 px.

### UX-009: Light app after a dark landing
- **Severity:** Low · **Status:** CS and CR (mock runs 02 vs 03+)
- **Classification:** Design recommendation
- **Problem:** The marketing page is dark with glows, but the app defaults to light. The switch at sign-in feels like moving to a different product.
- **Why it matters:** A theme switch at sign-in feels like a different product and breaks continuity.
- **Fix:** Pick one default (the app's theme) and let the landing follow `prefers-color-scheme`.
- **Verification:** A first visit to the landing page and to /today, with no stored preference, shows the same theme.

### Stage 2: Sign up and log in

### UX-014: The sign-up form has avoidable friction and weak trust signals
- **Severity:** Medium · **Status:** CR (`05-auth-desktop.png`, `06-auth-validation.png`); GitHub provider status is NV
- **Classification:** Confirmed (runtime)
- **Location:** [AuthPage.jsx](../../src/features/auth/AuthPage.jsx) and [schemas.js](../../src/features/auth/schemas.js)
- **Problem:**
  - **Generic provider icons.** The Google button uses a generic globe icon and the GitHub button a `</>` icon. They don't look like real Google or GitHub sign-in, so careful users hesitate.
  - **GitHub may not be configured.** GitHub is offered even if the server's GitHub sign-in is not set up. The project notes say its keys were unset (requires backend verification). Clicking it then ends in "This sign-in provider is not set up on the server yet".
  - **Extra field.** Sign-up asks for Name, Email, Password and a terms checkbox. Name could be taken from the email or asked for later.
  - **Duplicate hint.** On error, the password hint "At least 8 characters. Avoid common passwords." and the error "At least 8 characters" both show.
  - **Odd spacing.** The terms line reads "I agree to the terms and privacy policy ." with stray spaces before the links and the full stop.
  - **Two ways to switch.** The Sign up / Log in toggle at the top and "Already have an account? Log in" at the bottom both do the same thing.
- **Why it matters:** Every extra field and every doubtful-looking button costs sign-ups. A provider button that errors after the click is worse than none.
- **Fix:**
  1. Use the official Google "G" and GitHub mark SVGs (allowed under both brands' sign-in guidelines).
  2. Hide a provider button unless the server reports it as configured. Add a `providers` field to an existing public endpoint (backend), or hide GitHub until it is set up.
  3. Make Name optional, or move it to onboarding.
  4. When the password has an error, hide the hint and show only the error.
  5. Fix the spacing of the terms sentence.
  6. Replace the terms checkbox with the line "By creating an account you agree to the Terms and Privacy Policy" under the button, if legal review allows.
  7. Keep only one switch between Sign up and Log in.
- **Verification:**
  - Sign-up has at most 2 required inputs.
  - Provider buttons show the real logos.
  - No provider button leads to a "not set up" error.
  - A visual check of the error state shows one message per field.

### UX-007: Returning users land on Sign up, and there is no password reset
- **Severity:** Medium · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** `signInPath` in [auth.js](../../src/lib/auth.js) never sets `mode=login`, and [AuthPage.jsx](../../src/features/auth/AuthPage.jsx) defaults to sign-up. No forgot-password route exists.
- **Problem:** A signed-out user whose session expired is shown "Create account". A user who forgot their password has no way back.
- **Why it matters:** Returning users get a sign-up form, and users who forgot their password are locked out for good.
- **Fix:** Open redirects caused by the sign-in gate on Log in; the landing "Get started" can stay on Sign up. Add a reset flow (needs a backend endpoint).
- **Verification:** `/auth?next=/today` opens on Log in, and a "Forgot password?" link exists.

### Stage 3: Onboarding and the first day

### UX-006: Onboarding looks like the app and its progress indicator is wrong
- **Severity:** Medium · **Status:** CR (mock run 10, CLS 0.177; `laptop/L-1280-onboarding.png`, CLS 0.18)
- **Classification:** Confirmed (runtime)
- **Location:** [OnboardingPage.jsx](../../src/features/auth/OnboardingPage.jsx)
- **Problem:**
  - An un-onboarded user sees the full top bar: Today, Solve, "Daily done", score, tier, coins and streak chips. All of these mean nothing yet.
  - The progress marker at the top right is two dashes with no label, while its screen-reader label says "Step 1 of 1".
  - The topic chips and the three level cards are both choices, and it is unclear whether one or both are required.
  - "SQL" and "SQL and aptitude (Coming soon)" sit side by side.
  - The page promises an "Explorer badge".
  - Content jumps as the cards load.
- **Why it matters:** This is the first screen after sign-up. A busy dashboard frame and unclear choices make the first minute feel like work, which is exactly when new users leave.
- **Fix:**
  1. Render onboarding in `FocusLayout` (logo plus "Skip for now" only), like the assessment page already does.
  2. Make it two short steps with a visible "Step 1 of 2" label: (1) your level, three cards; (2) topics, optional, with "All topics" preselected.
  3. Remove the duplicate "SQL and aptitude" chip and the badge promise.
  4. End onboarding by opening the first question directly (`/solve/<daily-id>`), not the Today dashboard. That keeps the sign-up promise of a first question in under a minute.
  5. Reserve the card height so content does not jump.
- **Verification:**
  - No stats chrome is shown during onboarding.
  - CLS is under 0.1.
  - The progress label matches the number of steps.
  - From sign-up to first editor takes at most 3 clicks.

### UX-022: The stat chips in the top bar are unexplained numbers
- **Severity:** Medium · **Status:** CR (`laptop/L-1280-today.png` vs `laptop/L-1920-solve.png`)
- **Classification:** Confirmed (runtime)
- **Location:** `StatChip` in [AppShell.jsx](../../src/components/layout/AppShell.jsx) (around lines 128–133)
- **Problem:**
  - Below 1536 px (Tailwind `2xl`; the label has `max-2xl:hidden`, AppShell.jsx:51), the four chips show only an icon and a number: ☆ 1,248 · ◇ Spark 2 · coin 340 · flame 12. So on 1280 and 1366 px laptops, the most common sizes, the words "Score", "Tier", "Coins" and "Streak" never appear.
  - A new user sees "0", "Calibrating", "0" and "0" with no explanation.
  - The chips are buttons that open a detail modal, but nothing signals that.
  - Score and rating are two different numbers in two different places, which confuses people.
- **Why it matters:** Unexplained numbers in the most visible part of the screen create doubt ("what is 1,248?"). They also crowd out the navigation (UI-002).
- **Fix:**
  1. Keep only the **streak** chip in the top bar; it is the daily habit driver.
  2. Move score, tier and coins to a compact stats card on Today and to the account menu (UX-015).
  3. Give any chip that stays a visible label or a tooltip (`title` plus `aria-label`), and a hover state that shows it is clickable.
  4. Use the same word everywhere for score vs rating.
- **Verification:** At 1366×768 every number in the top bar has a visible label, or there is at most one chip.

### Stage 4: Getting around (navigation and structure)

### UX-015: There are two navigation systems, duplicate links, and no account menu
- **Severity:** High · **Status:** CR (every signed-in screenshot) and CS
- **Classification:** Confirmed (runtime)
- **Location:**
  - [AppShell.jsx:16-22](../../src/components/layout/AppShell.jsx#L16-L22) (the left rail: Problems, Library, Prep Hub, Tracks, Rankings, Profile, Store).
  - [AppShell.jsx:104-145](../../src/components/layout/AppShell.jsx#L104-L145) (the top bar: Today, Solve, Daily chip, search, stats, theme, avatar).
- **Problem:**
  - **Two places to look.** Navigation is split between a top bar and a left rail.
  - **Today is only in the top bar.** It is the home page, yet it is missing from the rail.
  - **Duplicate links.** "Solve" and the "Daily" chip go to the same place (the daily problem). Once the daily is done, "Daily done" goes to `/today`, the same as "Today". So two of the three top-bar links duplicate each other.
  - **No account menu.** The avatar goes straight to Profile. **Settings** is reachable only from a button on the Profile page. **Log out** is at the very bottom of Settings, under a large red "Delete account" button (`29-settings.png`).
  - **Inconsistent theme toggle.** Guests have no theme toggle, while signed-in users get it in the top bar and again in Settings.
- **Why it matters:** When users can't predict where things are, they feel lost and the app feels bigger and harder than it is. Not finding Log out is a classic trust problem: "can I even leave?"
- **Fix:**
  1. **One primary navigation**, in the left rail, in this order: Today, Problems, Learn (UX-016), Prepare (UX-016), Rankings. Highlight the active item.
  2. **Top bar** holds only the logo, search (`/` shortcut), the streak chip (UX-022) and an **account menu** on the avatar.
  3. The account menu holds: Profile, Settings, Store/coins, Theme (light/dark/system), Log out.
  4. Remove the "Solve" link and the Daily chip. The daily question lives on Today and gets a "Today's question" button.
  5. In Settings, move Log out to the top of the "Your account" card and make Delete account a secondary danger link (UX-021).
- **Verification:**
  - Every destination is reachable from exactly one navigation element.
  - Log out takes at most 2 clicks from any page.
  - Each rail item has a visible active state.

### UX-016: Too many overlapping learning sections, with duplicate entries
- **Severity:** High · **Status:** CR (`23-library.png`, `24-prep.png`, `25-tracks.png`, `14-problems-signedin.png`, `32-study.png`, `33-algorithms.png`, `34-practice.png`)
- **Classification:** Confirmed (runtime); design recommendation
- **Location:**
  - The routes in [router.jsx](../../src/app/router.jsx): `/library`, `/prep`, `/prep/:slug`, `/tracks`, `/tracks/:id`, `/study/:subject`, `/practice`, `/algorithms`, `/videos/:topic`, `/companies`.
  - The pages in `features/learning`, `features/prep`, `features/study` and `features/tracks`.
- **Problem:** A student preparing for placements must choose between all of these:

  | Section | What it offers |
  |---|---|
  | Problems | List, Today's problem, "Up next", **Prepare by company** grid |
  | Library | Coding roadmap, CS fundamentals, aptitude, algorithms |
  | Prep Hub | Where should I start, Study plans, Must-do lists, In-depth topics, Language skills |
  | Tracks | 40 company bubbles |
  | Practice | — |
  | Study | — |
  | Algorithms | — |

  Inside these sections:
  - **Duplicates.** "Placement Interview Plan" appears twice on the same Prep Hub page (in "Where should I start?" and in "Study plans"), and so does "Top 100 Interview Questions". The company grid appears on both Problems and Tracks.
  - **Unclear dividing lines.** Nothing explains how Library topics differ from Prep Hub "In-depth topics" (Graph Theory, DP), or Library "Algorithms" from `/algorithms`.
- **Why it matters:**
  - This is choice overload. Students who can't decide what to do next do nothing, then stop coming back.
  - The product's own promise is "one personalised question a day". The navigation contradicts it by offering 7 different starting points.
- **Fix:** Merge everything into three clear places, and keep the daily question as the default path.
  1. **Practice** (`/problems`): every judged problem, with filters for topic, difficulty, list (Top 100, Top 200, SQL 50) and company. The Prep Hub question lists become filter presets here, not separate pages.
  2. **Learn** (`/library`): topics in roadmap order. Each topic holds its lesson, video, algorithm animation and linked problems. Fold Study, Algorithms and Videos into topic pages.
  3. **Prepare** (`/tracks`): company tracks and multi-week plans, the things with a goal and a deadline. Fold the Prep Hub plans in here.
  4. Then:
     - Remove duplicate cards.
     - Give every section one sentence that says what it is for.
     - Make Today the place that recommends "what to do next" across all three.
  5. Keep the old routes as redirects so links don't break.
- **Verification:**
  - The rail has at most 5 items.
  - No card or list appears in two sections.
  - A new user can explain, in a quick test with 3 students, where to go to (a) practise arrays, (b) learn DP, (c) prepare for TCS.

### UX-020: Company tracks are a cloud of 40 coloured logo bubbles
- **Severity:** Medium · **Status:** CR (`25-tracks.png`)
- **Classification:** Confirmed (runtime); design recommendation
- **Location:** [TracksPage.jsx](../../src/features/tracks/TracksPage.jsx) and [CompanyCloud.jsx](../../src/features/tracks/CompanyCloud.jsx)
- **Problem:**
  - Companies are drawn as overlapping circles in strong brand colours, with dozens of decorative grey dots around them.
  - Bubble size and position carry no meaning.
  - Several bubbles show only a logo with no name (for example the orange, purple, red and blue ones near the edges).
  - Other names are cut off: "Goldman Sac…", "JPMorgan C…", "Walmart Glo…".
  - The order is random, so a student cannot quickly find "TCS".
  - The many third-party logos also make the page look like an affiliation. The footnote disclaims one, but the visuals say otherwise.
- **Why it matters:** The page looks impressive in a screenshot but is slow to use. A student who came for one company has to hunt for it, and the colour noise conflicts with the calm brand.
- **Fix:**
  1. Replace the cloud with a searchable grid or list, grouped by the existing categories (IT services, Product and big tech, …).
  2. Each row shows: name (in full), category, typical rounds, and the user's readiness once that is real (ARCH-001).
  3. Show a small monochrome initial or logo, not full-colour brand circles.
  4. Keep the search box, and focus it with `/` on this page.
  5. If the cloud is kept for marketing, move it to the landing page as a decorative element only.
- **Verification:** Every company name is fully readable. Typing "tcs" shows TCS first. The page passes a keyboard-only test (Tab moves through companies in order).

### UX-023: Library has empty sections, cut-off text and blank cards
- **Severity:** Low · **Status:** CR (mock, `23-library.png`); the real-mode data for CS fundamentals is NV
- **Classification:** Confirmed (runtime)
- **Location:** [LibraryPage.jsx](../../src/features/learning/LibraryPage.jsx)
- **Problem:**
  - The "CS fundamentals" heading and description render with **nothing under them**, leaving an empty band in the middle of the page.
  - Topic descriptions are cut to one line with "…" (for example "Recursion and backtra…", "Loops, conditions and your f…").
  - The four Algorithm cards are mostly empty space: a number at the top, the title at the bottom, and nothing in between.
  - Each roadmap stage uses its own colour (green, blue, purple, orange), with coloured icons.
- **Why it matters:** Empty or half-filled areas look unfinished and make users doubt the content's depth.
- **Fix:**
  1. Hide a section when it has no items, or show a clear empty state ("CS fundamentals lessons are coming in January").
  2. Allow two lines for descriptions, and show the full text on hover (`title`).
  3. Give the algorithm cards a small static preview, or make them compact rows.
  4. Use one neutral icon style for every stage, and show the stage by its number, not its colour (UI-004).
- **Verification:** No section heading renders without content. No title is cut off at 1366 px.

### Stage 5: Solving a problem (the core of the product)

### UX-024: Guests see a full editor full of features they can't use
- **Severity:** Medium · **Status:** CR (`09-solve-guest.png`)
- **Classification:** Confirmed (runtime)
- **Location:** [SolvePage.jsx](../../src/features/attempts/SolvePage.jsx)
- **Problem:** A signed-out visitor gets the complete solve screen:
  - Hints, Notes and Submissions tabs.
  - A Relaxed / Strict switch.
  - Dry run.
  - "Draft autosaves".
  - Run and Submit.
  - Most of these do nothing for a guest, or redirect to sign-up when clicked.

  In the screenshot the editor is also empty (C++, BUG-019), and the console says "This problem has no sample tests". Nothing on the page tells the guest what they can and cannot do.
- **Why it matters:** A guest arriving from the landing page tries things, gets bounced, and concludes the product is broken or a bait-and-switch.
- **Fix:**
  1. Add a slim banner above the editor for guests: "You're trying Calibr8 as a guest. Write code freely; sign in to run it. Your code is kept."
  2. For guests, hide the Submissions tab, the Strict switch, Dry run and "Draft autosaves". Show Notes as "Sign in to save notes".
  3. Keep the guest's code locally and restore it after sign-in (BUG-008).
  4. Make sure guests always get starter code in a language that has one (BUG-019).
- **Verification:** A guest sees the banner, no control silently redirects, and the code survives sign-in.

### UX-008: Run and Submit for guests redirect without warning
- **Severity:** Medium · **Status:** CR (`real/R11`)
- **Classification:** Confirmed (runtime)
- **Location:** `useSignInGate` in [hooks/index.js](../../src/hooks/index.js) and [SolvePage.jsx](../../src/features/attempts/SolvePage.jsx)
- **Problem:** Pressing Run as a guest navigates straight away to `/auth`. Combined with BUG-008, the code is lost. `useSignInGate` also treats a pending session as a guest, so a slow `me` call can bounce a signed-in user.
- **Why it matters:** A surprise redirect at the moment of first intent drives new users away.
- **Fix:** Show an inline "Sign in to run your code — your code is kept" dialog, keep the draft, and wait while the session is pending.
- **Verification:** As a guest, Run shows a dialog first. With a slow `/auth/me`, a signed-in user is not redirected.

### UX-010: At 1280×720 the editor shows about 12 lines once results are open
- **Severity:** Medium · **Status:** CR (`laptop/L-1280-solve.png`)
- **Classification:** Confirmed; design recommendation
- **Location:** [AppShell.jsx](../../src/components/layout/AppShell.jsx) (top bar), the [SolvePage.jsx](../../src/features/attempts/SolvePage.jsx) header and the result drawer split.
- **Problem:**
  - The app top bar (about 70 px) and the problem header bar (about 75 px) stack, so about 20% of a 720 px screen goes to chrome.
  - With the result panel open, the editor shows about 12 lines.
  - 1280×720 and 1366×768 are common laptop sizes once the browser's own chrome is taken off.
- **Why it matters:** The editor is the product, and on a typical laptop it gets the least space.
- **Fix:**
  - On Solve, merge the two bars: logo, problem title, mode, timer, Run and Submit in one 56 px row.
  - Remember the editor/results split and give it a sensible default.
  - Collapse the results panel to a header row until it has new output.
- **Verification:** At 1280×720 with results open, the editor shows at least 20 lines.

### UX-005: The Ananya button covers the editor and console, and appears where it should not
- **Severity:** Medium · **Status:** CR (mock runs 16, 21, 10, 41; `mock2/M03`)
- **Classification:** Confirmed (runtime)
- **Location:**
  - [AnanyaWidget.jsx](../../src/components/ai/AnanyaWidget.jsx) is rendered on every route by `RootLayout` ([OAuthReturn.jsx](../../src/app/OAuthReturn.jsx)).
  - Toasts use the same corner ([Toast.jsx:18](../../src/components/ui/Toast.jsx#L18)).
- **Problem:**
  - The 56 px floating button sits over the bottom-right of the result panel, where test output appears.
  - It shows in strict mode, where AI help contradicts the rules, in the timed assessment (`mock2/M-assessment.png`), and during onboarding.
  - At 1280×720 it sits on top of the "First failing case" box (`laptop/L-1280-solve.png`).
  - Toasts stack on top of it.
  - When opened, it only offers "one problem picked for your practice today" (`41-ananya.png`). That duplicates the daily question on Today, yet it takes the most prominent permanent spot on every screen.
- **Why it matters:** The floating button hides exactly the output users need to read, and appearing in strict mode and the assessment contradicts their rules.
- **Fix:**
  - On Solve, dock Ananya as a tab in the left pane or as a toolbar button.
  - Hide it on the strict-mode route (`/solve/:id/strict`), the assessment, `/onboarding` and `/auth`.
  - Move toasts to top-center or bottom-center.
  - Until Ananya does more than pick a problem, show its pick as a card on Today and remove the floating button.
- **Verification:** At 1280×720, nothing overlaps the result panel. Strict mode, the assessment and onboarding show no Ananya.

### UX-018: The Hints tab is always empty, and "Report a problem" doesn't exist
- **Severity:** Medium · **Status:** CS
- **Classification:** Confirmed (static); requires backend verification
- **Location:**
  - `toProblem` in [adapters.js:160](../../src/api/adapters.js#L160) always sets `hints: []` in real mode.
  - `revealHint` and `report` are `notAvailable` in [endpoints.js](../../src/api/endpoints.js).
  - The Hints component is in [SolvePage.jsx](../../src/features/attempts/SolvePage.jsx) (lines 34–70).
- **Problem:**
  - Every problem shows a Hints tab (with an `Alt+H` shortcut) that says "There are no hints for this problem yet".
  - The landing page sells a "Hint ladder: nudge, idea, approach", and the scoring copy explains hint costs.
  - When a student is stuck, which is the moment they most need help, they hit an empty tab.
- **Why it matters:** "Stuck with no help" is the single most common reason learners abandon coding practice. An empty promised feature makes it worse.
- **Fix:**
  1. If the backend has hint data, map it in `toProblem` and wire `revealHint`.
  2. If it doesn't, hide the Hints tab and the `Alt+H` shortcut, and remove the hint ladder from the landing page.
  3. Meanwhile, give stuck students a real path: link the topic's lesson and video ("Before you start" already exists — move it into the Hints tab as "Learn the idea first").
  4. Add "Report a problem" only when the endpoint exists.
- **Verification:** No problem shows an empty Hints tab. Every promise on the landing page about hints is true.

### UX-017: "Next problem" after a solve goes back to the full list
- **Severity:** Medium · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** `AcceptedSubmit` in [ResultDrawer.jsx](../../src/features/attempts/ResultDrawer.jsx) (around line 210) links "Next problem" to `/problems`.
- **Problem:**
  - Right after the best moment in the product (Accepted, +points), the main button sends the user to a list of 26 or more problems to choose from again.
  - An "Up next" list already exists on the Problems page (`14-problems-signedin.png`), but the solve screen doesn't use it.
- **Why it matters:** Momentum after a win is when users do a second problem. A choice screen at that moment ends many sessions.
- **Fix:**
  1. Link "Next problem" to the first item of the same "Up next" recommendation (same topic, a bit harder), via `/solve/<id>`.
  2. Show the next problem's title on the button: "Next: Twin Ledger Sum →".
  3. Add a quieter "Back to all problems" link.
  4. Make sure that navigating to the next problem resets the editor (BUG-001).
- **Verification:** After Accepted, one click opens a new problem with its own starter code.

### UX-019: Leaving the page loses work without a warning
- **Severity:** Medium · **Status:** CS (no `beforeunload` or `useBlocker` anywhere in `src/`)
- **Classification:** Confirmed (static)
- **Location:** [SolvePage.jsx](../../src/features/attempts/SolvePage.jsx), [StrictSolvePage.jsx](../../src/features/strict-mode/StrictSolvePage.jsx) and [AssessmentPage.jsx](../../src/features/tracks/AssessmentPage.jsx)
- **Problem:** Clicking a rail link, the back arrow, a search result or the browser back button while coding leaves at once. That is fine where drafts are saved. It is not fine for:
  - guests (no drafts, BUG-008)
  - strict mode (no drafts, BUG-009)
  - the assessment (no saving, BUG-020)
- **Why it matters:** Losing 20 minutes of code to a misclick is the kind of moment people remember and tell friends about.
- **Fix:**
  1. Use React Router `useBlocker` with a small "Leave this problem? Your code is not saved" dialog, only when there is unsaved work.
  2. Add a `beforeunload` handler for closing the tab or reloading.
  3. Better still, save locally (BUG-008, BUG-020) and then no warning is needed.
- **Verification:** With unsaved guest code, clicking another rail item shows the dialog. After saving, no dialog appears.

### Stage 6: Learning features and special modes

### UX-001: Dry run shows an invented trace and calls it real
- **Severity:** High · **Status:** CS and CR (mock run 22, `real/R10`)
- **Classification:** Confirmed (runtime)
- **Location:** [DryRunPage.jsx](../../src/features/attempts/DryRunPage.jsx). In real mode the data comes from `preview('POST','/dry-runs')` in [endpoints.js](../../src/api/endpoints.js).
- **Problem:** The page says "Built from a real execution trace, not a guess" (line 125) and charges coins or free credits (lines 137, 143). In `real/R10-dry-run-real.png`, the user's code is the single line `# TWO SUM starter`. The page still steps through a sliding-window deque trace on `readings = [4, 8, 5, 1, 7]`, highlights "Line 15", shows variables `r`, `x`, `left`, `best` and `k`, and labels the run "Paid with a free credit".
- **Why it matters:** Learners will reason from a trace that is not theirs. Once someone notices, they distrust every other number in the product.
- **Fix:** Hide the feature in real mode until there is a backend, or label it clearly as an illustrative example and remove the coin pricing.
- **Verification:** In real mode, no fabricated trace is shown as the user's own.

### UX-002: SQL practice always says "Result sets match"
- **Severity:** High · **Status:** CS and CR (mock run 37)
- **Classification:** Confirmed (runtime)
- **Location:** [SqlPage.jsx:54](../../src/features/attempts/SqlPage.jsx#L54)
- **Problem:** Run reports success whatever the query is.
- **Why it matters:** Users learn wrong SQL and believe it is correct.
- **Fix:** Same approach as UX-001: hide it, or execute the query for real.
- **Verification:** A wrong query does not report a match.

### UX-003: Reveal and Revise pages show fabricated personal stats
- **Severity:** Medium · **Status:** CS and CR (mock runs 35, 36)
- **Classification:** Confirmed (runtime)
- **Location:** [RevealPage.jsx](../../src/features/today/RevealPage.jsx) and [RevisePage.jsx](../../src/features/today/RevisePage.jsx)
- **Problem:**
  - Both pages show hard-coded figures: "23 rated solves, top 38%", "Arrays", "3 free dry runs" and "Notes 24".
  - One button goes to `/problems/bracket-relay`, a mock slug.
  - The confetti loops forever.
  - Track pages show readiness ("88% · You are ready", "Best attempt 74%", `mock2/M-track.png`), and the assessment returns a score. In real mode both come from `preview()`, so they are canned and do not depend on the user's answers.
- **Why it matters:** Fabricated personal figures are the fastest way to lose a learner's trust once noticed.
- **Fix:** Compute the figures from real data, or remove them. Run the confetti once, and skip it when reduced motion is set.
- **Verification:** A new account sees its own (zero) figures.

### UX-004: Strict mode promises things the system does not do
- **Severity:** High · **Status:** CS (frontend), plus a read-only backend grep that found no strict-mode concept
- **Classification:** Confirmed; architectural
- **Location:**
  - [StrictSolvePage.jsx](../../src/features/strict-mode/StrictSolvePage.jsx): "1.5×", "The timer is already running on the server" (line 161), a "Connected" heartbeat (line 99), and "unlock costs N coins".
  - [endpoints.js](../../src/api/endpoints.js): `submit` sends no mode, and `unlockAttempt`, `heartbeat` and `quickCheck` are client no-ops.
  - [RankingsPage.jsx](../../src/features/social/RankingsPage.jsx): copy says strict solves earn more.
- **Problem:** Users accept fullscreen, paste blocking and telemetry consent in exchange for a 1.5× multiplier and a "verified" badge. The server never learns the attempt was strict.
- **Why it matters:** The product makes promises about scoring it cannot keep. The consent text also references an accommodation setting that does not exist in Settings.
- **Fix:** Either implement strict mode on the server (mode on submit, a server timer, and server-side unlocks; this is architectural), or present it honestly as "Practice under exam conditions" with no score claims until then.
- **Verification:** Every claim on the strict pages is backed by a backend field, or has been removed.

### Stage 7: Coming back, profile and account

### UX-021: Settings puts the destructive action first, and unsaved state is unclear
- **Severity:** Low · **Status:** CR (`29-settings.png`)
- **Classification:** Confirmed (runtime)
- **Location:** [SettingsPage.jsx](../../src/features/social/SettingsPage.jsx)
- **Problem:**
  - In "Your account", **Delete account** is a solid red button on the left. **Log out**, the action people actually want, is a small outlined button on the right.
  - "Save changes" and "Save" are grey with no hint whether they are disabled ("nothing changed") or just styled that way.
  - The page is one long form in 6 sections, each with its own Save button. Users can't tell whether editing two sections and pressing one Save keeps both.
  - The Google row says "Not connected" with no button. It also may not show the correct state for a user who signed in with Google (NV).
- **Why it matters:** Users fear breaking something in Settings. A loud delete button and unclear saving make the page feel risky.
- **Fix:**
  1. Make Log out the normal secondary button at the top of "Your account". Make Delete account a red text link that opens the existing confirmation.
  2. Show "No changes" text next to a disabled Save, and "Unsaved changes" when the section is dirty.
  3. Warn on leaving with unsaved edits (same approach as UX-019).
  4. In Connected accounts, show the real Google link state, or explain "You signed in with Google".
- **Verification:** At a glance, the visual weight of Log out is greater than Delete. Every Save button's state is labelled.

### UX-011: The Privacy page promises a data export that does not exist
- **Severity:** Low · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** [legal/index.jsx](../../src/features/legal/index.jsx) ("export your data … from Settings"); [SettingsPage.jsx](../../src/features/social/SettingsPage.jsx) has no export.
- **Problem:** The privacy text lists a user right that the product does not offer. Its strict-mode section also describes telemetry that the frontend never sends (the heartbeat is a no-op; see UX-004).
- **Why it matters:** Privacy statements are commitments, and India's DPDP Act gives users data rights. The page is marked "Draft, pending legal review", but it is live.
- **Fix:** Add an export (requires a backend endpoint), or change the text to describe what actually exists.
- **Verification:** Every right listed on the Privacy page can be exercised in the product.

---

## 5. Visual design

> UI-005 (spacing, wrapping toolbar, button heights) was found in the screen-by-screen pass and is written out in §7.4.

**Overall:** the foundation is good. There is a real token system (`src/styles/index.css`), a monochrome palette, consistent radii, and a clean two-pane Solve screen. What hurts it is a layer of decoration on top (glows, gradients, glass, many colours and pills) that fights the calm token system and reads as a generic template.

### UI-001: Hard-coded glows and coloured gradients break the monochrome system
- **Severity:** Medium · **Status:** CS
- **Classification:** Design recommendation
- **Count:** Brand-blue `rgba(47,139,255…)`, violet `rgba(139,123,255…)`, pink `#ff4f9a` or coloured `blur-2xl/3xl` blobs appear in **8 component files**: guards, ResultDrawer, AuthPage, legal, ProfilePage, RankingsPage, DailyPractice and RevealPage. The count excludes `styles/` and `mocks/`, and excludes `shadow-glow`, which maps to a neutral token.
- **Location (examples):**
  - [guards.jsx:10](../../src/app/guards.jsx#L10): `drop-shadow(rgba(47,139,255,.45))` on the loader.
  - The [legal/index.jsx](../../src/features/legal/index.jsx) 404 page logo uses the same blue drop-shadow.
  - [ProfilePage.jsx:62](../../src/features/social/ProfilePage.jsx#L62): a violet shadow and a `#ff4f9a` gradient.
  - [DailyPractice.jsx:77](../../src/features/today/DailyPractice.jsx#L77): a coloured `blur-2xl` blob on every card.
  - The Accepted panel in [ResultDrawer.jsx](../../src/features/attempts/ResultDrawer.jsx) has a green `blur-3xl` blob.
  - The landing aurora (`LandingBackground.jsx`, skimmed).
- **Problem:** The tokens say "neutral greys, with colour only for state" (`--accent: #ededed`, `--success`, `--danger`). These literals add blue and pink light that no token defines. The result is inconsistency between screens, and the generic glowing-dark-SaaS look that reads as template output.
- **Why it matters:** Inconsistent colour weakens the brand, and the glow look reads as template-made. That undercuts the "precise judge" positioning.
- **Fix:** Remove decorative glows. Allow colour only through state tokens (`--success`, `--warn`, `--danger`, difficulty). Add an ESLint `no-restricted-syntax` rule, or a stylelint check, that bans `rgba(` and hex literals in `className` outside `styles/`.
- **Verification:** `grep -rE "rgba\(|#[0-9a-f]{6}" src --include=*.jsx` returns only allow-listed files.

### UI-002: Everything is a glass card with a shadow and a pill
- **Severity:** Low · **Status:** CS and CR
- **Classification:** Design recommendation
- **Location:**
  - [Card.jsx](../../src/components/ui/Card.jsx) applies backdrop blur and a shadow to every card.
  - The [AppShell.jsx](../../src/components/layout/AppShell.jsx) top bar uses glass with a shadow, plus 4 stat chips, a Daily chip, search, theme and avatar.
- **Problem:**
  - When every surface floats, nothing stands out, and the top bar competes with the content.
  - Backdrop blur on many cards also costs paint time.
  - At 1280×720 (`laptop/L-1280-today.png`) the top bar holds 11 controls: logo, Today, Solve, Daily done, search, 4 stat chips, theme and avatar. 8 of them are pill-shaped.
- **Why it matters:** Without visual hierarchy users must scan everything, and the top bar competes with content on every page.
- **Fix:**
  - Use flat cards with a 1 px `--line` border and no shadow.
  - Keep elevation for popovers and modals only.
  - Reduce the top bar as described in UX-015 and UX-022.
- **Verification:** A design review against the proposed system in §8.

### UI-003: Modal hides its scrollbar
- **Severity:** Low · **Status:** CS
- **Classification:** Design recommendation
- **Location:** [Modal.jsx](../../src/components/ui/Modal.jsx). The scroll container hides its scrollbar.
- **Problem:** Long modals (level details, consent) give no hint that there is more content below.
- **Why it matters:** Users miss content below the fold in long dialogs, such as the strict consent text.
- **Fix:** Show a thin scrollbar, or a fade at the bottom edge.
- **Verification:** A long modal shows a scrollbar or fade when it overflows.

### UI-004: No rule for when colour is used
- **Severity:** Low · **Status:** CR (`23-library.png`, `24-prep.png`, `25-tracks.png`, `26-rankings.png`, `14-problems-signedin.png`)
- **Classification:** Design recommendation
- **Location:**
  - Library stage colours and icon tiles in [LibraryPage.jsx](../../src/features/learning/LibraryPage.jsx).
  - Prep Hub icon tiles in [PrepPages.jsx](../../src/features/prep/PrepPages.jsx).
  - Tier dots and bars in [RankingsPage.jsx](../../src/features/social/RankingsPage.jsx).
  - Company brand tiles in [CompanyCloud.jsx](../../src/features/tracks/CompanyCloud.jsx) and on the Problems sidebar.
- **Problem:** Besides state colours (easy / medium / hard, success / error), many pages add their own palette:
  - Library: green, blue, purple and orange stages.
  - Prep Hub: a different pastel tile per card.
  - Rankings: 7 tier colours.
  - Problems sidebar and Tracks: full brand colours for 8–40 companies.

  None of these colours carries the same meaning on two pages. A purple tile in Library ("Data structures") and a purple dot in Rankings ("Nova") mean unrelated things.
- **Why it matters:** When colour is everywhere, the colours that matter (red for failing tests, green for accepted) lose their signal. Pages also look like they came from different products.
- **Fix:**
  1. Write the rule in §8: colour is only for **state** (difficulty, pass/fail, warnings) and **tiers**.
  2. Make icon tiles neutral (`--fill` background, `--fg` icon).
  3. Show company marks in monochrome.
  4. Keep the 7 tier colours, but only next to a tier name.
- **Verification:** Open Library, Prep Hub, Tracks and Problems side by side: the only colours are difficulty, status and tier.

---

## 6. Accessibility

> A11Y-004 (selected level pills fail contrast in the light theme) is written out in §7.4.

### A11Y-001: Modals steal focus back while the user is working in them
- **Severity:** High · **Status:** CR (`laptop/results.json`, run F01)
- **Classification:** Confirmed (runtime)
- **Location:** [Modal.jsx:16-43](../../src/components/ui/Modal.jsx#L16-L43). The effect depends on `[open, dismissable, onClose]`. Callers pass an inline `onClose`, so every parent re-render re-runs the effect: it restores focus to the opener, then focuses the first element.
- **Problem:**
  - The Solve page re-renders every second (PERF-006), so any modal opened there has its focus reset every second.
  - **Controlled test:**
    1. On Solve, I opened the strict-mode switch dialog. Its candidates were "Stay relaxed" and "Open in strict · 1.5×".
    2. I focused "Open in strict · 1.5×" and read `document.activeElement` straight away. It was that button.
    3. 3 s later, `activeElement` was "Close".
  - **Control case:** the same test on the Today page's level picker, a page that does not re-render every second, kept focus. So the bug shows up wherever the parent re-renders.
  - Keyboard and screen-reader users on the Solve page are thrown back to the first control of the dialog every second.
- **Why it matters:** Keyboard and screen-reader users cannot operate dialogs on the Solve page at all.
- **Fix:** Keep `onClose` in a ref and depend only on `open`. Run the focus-in and restore logic only when `open` changes.
- **Verification:** Repeat the test: focus a later button, wait 3 s, and `document.activeElement` is unchanged.

### A11Y-002: Secondary text and code comments fail contrast
- **Severity:** Medium · **Status:** CR (computed from the tokens)
- **Classification:** Confirmed (runtime)
- **Measurements:**

  | Text | Background | Ratio | WCAG |
  |---|---|---|---|
  | `--subtle` #737373 (dark theme) | `--bg` | 4.18 | fails 4.5:1 |
  | `--subtle` #737373 (dark theme) | `--card` | 3.92 | fails 4.5:1 |
  | `--subtle` (light theme) | #f5f5f5 | 4.35 | fails 4.5:1 |
  | Code gutter | — | 2.71 dark / 2.42 light | fails 3:1 |
  | Syntax comments | — | 3.02 dark / 2.42 light | fails 4.5:1 |

- **Why it matters:** Metadata, line numbers and comments are hard to read for low-vision users and on poor laptop screens, and they fail WCAG 2.2 AA.
- **Fix:** Use dark `--subtle` at #8a8a8a or lighter, and light `--subtle` at #6b6b6b or darker. Move the gutter and comment tokens to at least 4.5:1 (comments) and 3:1 (gutter).
- **Verification:** Re-run the contrast calculation. All text tokens are ≥ 4.5:1 on `--bg`, `--card` and `--code`.

### A11Y-003: Error toasts are announced politely
- **Severity:** Low · **Status:** CS
- **Classification:** Confirmed (static)
- **Location:** [Toast.jsx:18](../../src/components/ui/Toast.jsx#L18) wraps every toast in a single `role="status" aria-live="polite"` region.
- **Why it matters:** Screen-reader users may miss error messages announced politely behind other speech.
- **Fix:** Render danger toasts in a separate `role="alert"` region.
- **Verification:** With a screen reader, an error toast is announced immediately (an `role="alert"` region is present).

---

## 7. Screen-by-screen and modal-by-modal audit (laptop)

This section covers every route in the app (37, from `src/app/router.jsx`, plus the tabs and sections inside them) and every modal or blocking dialog. The dialogs were counted from every `<Modal>`, `<StateDialog>` and `window.confirm` in the code: **26 live in-app dialogs** (the four stat-detail variants counted separately), **1 dead dialog** (Report a problem, in an unrouted page) and **2 native browser confirms**. Overlays that are not dialogs (results drawer, search, toasts, intro splash, theme-preview banner) are covered too. Each entry gives:
- **Evidence:** the screenshot, or the file where the problem was found in the code.
- **Works:** what to keep.
- **Problems:** what the user meets.
- **Fix:** what to change.

Where a numbered finding already covers a problem, the entry points to it rather than repeating it. Larger problems found only in this pass are new findings UX-025 to UX-037, written out in full in §7.4. Small problems are fixed in place and have no ID.

**About the evidence:**
- The `screens/` shots are 1366×768 with mock data, so names and numbers in them are not judged.
- `P03` was taken at `/library/arrays`. That is not a real topic slug (the real one is `array`), so the shot shows what a mistyped or outdated topic link produces. The real topic pages are in `screens2/T01`–`T03` (UX-027).
- `screens2/` holds a second 1366×768 mock pass: topic pages, the Revise and Store tabs, the full Settings page, the open results drawer, and Study.

### 7.0 Performance rules for every fix in this section

The fixes in §7 must not undo the performance work in PERFORMANCE_AUDIT.md. Check each change against these rules before merging:

1. **No new full-catalogue fetches.** Topic pages, search, prep plans and the Today page ask the server only for what they show (paged or filtered), never the whole `/problems` list (PERF-001).
2. **Heavy libraries load on demand only.** PDF and DOCX parsing for the resume check (UX-032), and anything else over about 30 KB, goes behind a dynamic `import()` that runs when the feature is used, not on page load (PERF-003, PERF-004).
3. **Reserve space for anything that loads.** Every skeleton has the final height, so new cards and banners add no layout shift. CLS stays under 0.1 on every page (UX-031, Rankings).
4. **Fewer blocks, not more.** Slimming Today (UX-028) and the profile (UX-037) must remove requests and DOM, not hide them with CSS. When a block goes, its queries go with it.
5. **State-aware UI reads data already fetched.** The stat modal buttons (UX-030), the daily and streak state, and the level picker reuse the existing TanStack Query caches. No new polling, except payment status while the "Waiting for confirmation" dialog is open, and that stops when it closes.
6. **Timers and live counters stay in leaf components** (PERF-006), including any new countdown in strict mode or the assessment.
7. **Measure after each step.** Re-run the throttled loads from PERFORMANCE_AUDIT.md (landing LCP, Solve blocking time, JS size) and the 1366×768 screenshot pass. A UX fix that makes any of them worse is not done.

### 7.1 Pages: public and sign-in

**`/` Landing** · `screens/P22-landing-guest-top.png`, `laptop/L-*-landing.png`
- **Works:** headline; honest scoring section; the intro respects reduced motion and is skipped by any key.
- **Problems:**
  - UX-012, UX-013, UX-009, UI-001, PERF-002.
  - The intro splash (`features/landing/IntroSplash.jsx`) runs a scripted timeline of about 4–5 s once per tab session. A first-time visitor's first seconds are an animation, not the offer.
- **Fix:**
  - Do UX-012 and UX-013.
  - Show the splash at most once per browser (store the flag in `localStorage`), keep it under 1.5 s, and never show it to someone who arrives on a deep link.

**`/privacy`, `/terms`** · `screens/P11-terms.png`
- **Works:** short, plain sections.
- **Problems:**
  - UX-011: Privacy promises a data export.
  - Terms tells users "Draft, pending legal review" in its lead.
  - Terms ("Fair play") repeats the strict-mode quick-check and bonus promise that the system does not keep (UX-004).
  - When signed in, the page shows the app top bar above the marketing footer and has no left rail. It is a third layout, different from both the landing page and the app (UX-031 has the same cause).
- **Fix:**
  - Remove "Draft" from public copy, or keep the page unlinked until the legal review is done.
  - Align the "Fair play" text with what the backend enforces.
  - Render legal pages in the marketing layout whether or not the user is signed in.

**`/auth` Sign up / Log in** · `screens/M35-auth-login.png`, `laptop/`
- **Works:** per-field errors; password toggle; "Explore as a guest".
- **Problems:**
  - UX-014, UX-007.
  - At 1366×768, "Explore as a guest" sits at the very bottom edge, below the card. The Google and GitHub buttons show as greyed out in mock mode (they are disabled when `USE_MOCKS` is set, `AuthPage.jsx:30-31`). In real mode, check they look enabled.
  - The guest top bar has only "Get started" and no "Log in". A returning user has to go through "Get started" and then switch tabs.
- **Fix:**
  - Add a "Log in" text link next to "Get started" in the guest top bar (`AppShell.jsx`, `TopBar`).
  - Move "Explore as a guest" inside the card, under the primary button.

**`/onboarding`** · `screens/M32-onboarding-full.png`
- **Works:** clear starting levels with ratings; ends in "Get my first question".
- **Problems:**
  - UX-006.
  - The page offers three ways to set a level: a starting-level card, "Start from scratch" and "Set a level for each topic instead". A new user has to work out how they relate.
  - The "SQL and aptitude · Coming soon" chip sits next to working "SQL" and "Aptitude" chips.
- **Fix:**
  - Keep one control: the three level cards. Move "per topic" behind a "More options" link, and fold "Start from scratch" into the Easy card's description.
  - Remove the "Coming soon" chip.

**`/u/:handle` Public profile** · `screens/P13-public-profile.png`
- **Problems:** BUG-007 (shows a mock user in real mode); UX-031 (CLS 0.69 and a mixed layout).
- **Fix:** see BUG-007 and UX-031.

**`*` Not found** · `screens/P16-notfound.png`
- **Works:** friendly copy and two exits.
- **Problems:**
  - UI-001: blue glow.
  - Unknown topic, plan and algorithm slugs do not reach this page. They render a half-empty page instead (UX-027).
- **Fix:** route every "slug not found" case to this component.

### 7.2 Pages: the signed-in app

**`/today` Today** · `screens/P01-today-full.png`, `M28-search.png` (top fold)
- **Works:** greeting; daily card with the hint chain; "Take a stretch question" once the daily is done.
- **Problems:** UX-028 (overloaded page, duplicate stats, mislabelled links); UX-022.
- **Fix:** see UX-028.

**`/problems` Problems** · `screens/P02-problems-full.png`, `P21-guest-problems.png`
- **Works:** good table; progress ring and difficulty bars; "Up next"; "Surprise me".
- **Problems:**
  - PERF-001; UX-016 ("Prepare by company" duplicates Tracks); UI-004 (company brand colours).
  - The "Topic" column is plain text. It does not filter to that topic, and does not link to the topic page.
  - Status icons (tick, circular arrows, empty circle) have no legend. The circular-arrows icon means "attempted", but nothing says so.
- **Fix:**
  - Make the topic cell a link to `/problems?topic=…`.
  - Add `title` and `aria-label` to the status icons ("Solved", "Attempted", "Not started"), and a one-line legend above the table.

**`/problems/:id`** (redirect to Solve) and the unrouted `ProblemPage`
- **Problems:** UX-018: "Report a problem" exists only in the unrouted `features/problems/ProblemPage.jsx`, so users cannot report a broken problem.
- **Fix:** move the Report modal into the Solve page's overflow menu, and delete the dead page.

**`/solve/:id` Solve** · `screens/M15`–`M20`, `M30`, `screens2/D1`–`D2`, `laptop/`
- **Works:** two panes; tier bars; shortcuts; "Your attempts" prompt for guests.
- **Problems:**
  - BUG-001, BUG-019, UX-024, UX-008, UX-010, UX-005, UX-018, UX-017, UX-019, A11Y-001.
  - Tabs: Notes says "Saved to your revisit list" but does not link to it (the list is on `/revise`). In Submissions, rows are not clickable, so a user cannot reopen an old submission's code.
  - "This problem has no sample tests" shows in the console when a problem has no samples. Run then has nothing to run against, but the Run button stays enabled.
  - In mock mode, pressing Run on such a problem **crashed the whole page** to "Something went wrong" (`screens2/D1-drawer-run.png`; console: `Cannot read properties of undefined (reading 'findIndex')` at [ResultDrawer.jsx:116](../../src/features/attempts/ResultDrawer.jsx#L116), `data.cases.findIndex`). The mock run response has no `cases`; the real adapter always returns an array (`adapters.js:175`), so real mode should not crash here. But it shows that the Solve page has no error boundary of its own: one bad response replaces the editor with a full-page error.
  - After Submit, the drawer can read "0 of 0 tests passed" next to tier bars that show Tier 1 and 2 cleared (`screens2/D2-drawer-submit.png`, mock; [ResultDrawer.jsx:152](../../src/features/attempts/ResultDrawer.jsx#L152) defaults missing counts to 0). NV in real mode.
- **Fix:**
  - Notes: make the hint "Saved. See all notes in Revise" a link to `/revise`.
  - Submissions: clicking a row opens its code read-only, with "Load into editor".
  - Disable Run with a tooltip ("No sample tests; use Submit") when `samples.length === 0`.
  - Guard `data.cases ?? []` in the drawer, and wrap the drawer and editor panes in their own error boundary with "Reload results" so the code stays on screen.
  - Hide the "x of y tests passed" line when the counts are missing, instead of showing "0 of 0".

**`/solve/:id/strict` Strict** · `screens/M29-strict-consent.png`
- **Problems:** UX-004, BUG-004, BUG-009, UX-005; UX-026 (the quick check asks about a fixed line of code; unreachable in real mode today); see also the strict dialogs in §7.3.
- **Fix:** see those findings.

**`/solve/:id/dry-run` Dry run** · `screens/P18-dryrun.png`
- **Works:** three clear input choices, each with its coin cost; the balance is shown next to the button; refunds are promised on failure.
- **Problems:**
  - UX-001: the lead says "Built from a real execution trace, not a guess", but real mode shows a canned trace. The page also asks for 20–40 coins for it. Whether real coins are deducted for the preview trace was not checked (NV).
  - The breadcrumb is "Solve / Dry run". It does not name the problem, and "Solve" opens the generic Solve entry, not this problem.
- **Fix:**
  - UX-001. Until the trace is real, do not charge coins for it.
  - Breadcrumb: "Problems / <problem title> / Dry run", with the title linking back to `/solve/:id`.

**`/sql/:id` SQL practice** · `screens/P17-sql.png`
- **Works:** schema cards with keys and types; expected columns; "Read-only role · 2 s timeout" sets expectations.
- **Problems:**
  - UX-002 (always says "Result sets match").
  - The SQL page looks and behaves differently from the coding Solve page. It has no Hints, Notes or Submissions tabs, no timer, and Run and Submit sit under the editor instead of in the header. A student switching between the two has to relearn the screen.
  - The "Relaxed · 1.0×" chip uses a lock icon, which reads as "locked" or "strict".
  - Before the first run there is no results area, so the student cannot tell where output will appear.
- **Fix:**
  - UX-002.
  - Reuse the Solve layout (left tabs, right editor with docked results) for SQL, with the schema as the first left tab.
  - Use the same mode chip and icon as Solve.
  - Show an empty results panel ("Run your query to see rows here").

**`/problems/:id/result` Result**
- **Problems:** UX-033 (a result link only works in the browser where the problem was solved); UX-017; BUG-013 ("Create card" goes to `/profile#share`, whose buttons do nothing).
- **Fix:** see UX-033, UX-017 and BUG-013.

**`/revise` Revise** · `screens/P14-revise.png`
- **Works:** clear explanation of the 3/7/21-day spacing; one table; per-row "Revise" button.
- **Problems:**
  - UX-003 (preview data in real mode).
  - Even once data is real, two values are fixed in the code: "Start revision" always opens `/problems/bracket-relay` (`RevisePage.jsx:19`), and the Notes counter is always 24 (`RevisePage.jsx:29`).
  - The four counters (Due today, This week, Notes, Mistakes logged) look like cards but do nothing when clicked.
- **Fix:**
  - Make "Start revision" open the first due item, and compute Notes from the notes data.
  - Make each counter switch to the matching tab.

**`/revise?tab=mistakes` Mistake journal** · `screens2/R1-revise-mistakes.png`
- **Works:** short, specific entries ("Off-by-one when shrinking the window"), with problem, verdict and age.
- **Problems:** entries cannot be clicked ([RevisePage.jsx:57-60](../../src/features/today/RevisePage.jsx#L57)), so the student cannot open the problem or the failing submission from the mistake. Preview data in real mode (UX-003).
- **Fix:** make each entry a link to the problem, with "Retry" on the right.

**`/revise?tab=notes` Notes and revisit list** · `screens2/R2-revise-notes.png`, code
- **Works:** each note has Edit (to Solve) and Revisit links (`RevisePage.jsx:73-74`).
- **Problems:** notes are kept in this browser (ARCH-002), but the tab does not say so.
- **Fix:** say "Saved on this device" until notes are stored on the server.

**`/revise?tab=weak` Weakness dashboard** · `screens2/R3-revise-weak.png`
- **Works:** topic health bars; most common failure type; a concrete "What to do next".
- **Problems:**
  - The "What to do next" items are links (`RevisePage.jsx:98`), but they look like plain text, with no underline or colour.
  - The failure bars are all red, so "Compile error: 1" looks as alarming as "Time limit: 6".
- **Fix:** style the links as links. Use one neutral bar colour and keep red for the top item only, or drop colour (UI-004).
  - Label the main button "Revise 2 due now", and disable it when nothing is due.

**`/reveal` Reveal**
- **Problems:** UX-003 (fabricated stats; confetti loop).
- **Fix:** see UX-003.

**`/library` Library**
- **Problems:** UX-023, UX-016.
- **Fix:** see UX-023 and UX-016.

**`/library/:topic` Topic** · `screens/P03-topic.png`
- **Works:** stage breadcrumb; progress ring; difficulty filter; previous and next topic.
- **Problems:** UX-027: 9 of the 16 roadmap topics (Hashing, Sliding window, Binary search and others) always show "Problems for … are being written", although the Problems list has their problems (`screens2/T01-topic-hashing.png`). An unknown slug renders the same state instead of a 404.
- **Works when mapped:** `/library/array` lists its problems with a progress ring (`screens2/T03-topic-array.png`).
- **Fix:** see UX-027.

**`/videos/:topic` Video** · `screens/P04-video.png`
- **Problems:**
  - UX-025: the breadcrumb is always "Sliding window", the placeholder text is visible, and "After this" is hard-coded.
  - Seeking ahead is disabled and the concept check stays locked until 90% is watched. A student revising a video they have already seen has to sit through it again.
- **Fix:**
  - UX-025.
  - Allow seeking once a video has been watched to 90% before. Only the first viewing is gated.

**`/algorithms` Algorithms list** · `screens/P05-algorithms.png`
- **Works:** search plus category filter; complexity on every card; grouped sections.
- **Problems:**
  - UX-016 (overlaps the Library roadmap).
  - Some cards show a green tick with no label or legend. It is not clear whether it means "read", "practised" or "recommended".
  - All 26 cards look identical apart from the title. Nothing shows which algorithms matter most for placements, or where to start.
- **Fix:**
  - Fold it into Learn as a tab (UX-016).
  - Label the tick ("Read") with a `title` and a one-line legend.
  - Add a "Start here" marker or order by placement importance.

**`/algorithms/:slug` Algorithm** · `screens/P06-algorithm.png`
- **Works:** strong content; complexity table; step-through.
- **Problems:**
  - UX-025: every algorithm links the binary-search video "Why halving works" (`AlgorithmPage.jsx:67`).
  - "Practise (4)" opens the unfiltered `/problems` (`AlgorithmPage.jsx:44`).
- **Fix:**
  - UX-025.
  - Link to `/problems?topic=<algorithm topic>`, and show the count of matching problems.

**`/prep` Prep Hub** · `mock2/`
- **Problems:** UX-016.
- **Fix:** see UX-016.

**`/prep/topics` In-depth topics** · `screens/P07-prep-topics.png`
- **Works:** each card shows duration, question count and level.
- **Problems:**
  - Same cards as Prep Hub (UX-016).
  - The question counts (27, 22, 26 and so on) count planned questions. Most are not in the editor yet (UX-029), but the card does not say so.
- **Fix:** show "12 of 27 ready to solve".

**`/prep/:slug` Prep plan** · `mock2/M-prep-plan.png`
- **Problems:** UX-029 (mostly "Not added yet"; counts disagree; browser-only progress; native `window.confirm`).
- **Fix:** see UX-029.

**`/study`, `/study/:subject`, `/study/:subject/:topic` Study** · `screens/P09-study.png`
- **Problems:**
  - UX-016 (fourth learning section).
  - In mock mode, the page shows the raw message "No mock for GET /study/subjects". It is a mock gap, but it shows UX-034: raw technical errors reach users.
- **Reviewed in code only** (`features/study/StudyPages.jsx`): the three Study routes read real endpoints (`/study/subjects`, `/study/subjects/:slug`, `/study/topics/:slug`). Mock mode has no handlers for them (`screens2/ST1-study-subject.png`, `ST2-study-topic.png` show only the error), and real mode was not run, so nothing here is confirmed visually.
- **From the code:**
  - Subject page: chapters as an accordion, one open at a time.
  - Topic page: markdown lesson plus a "Check yourself" quiz graded by the server, with explanations. This is good.
  - The topic page has no previous/next topic links, only "All chapters", so working through a chapter means going back to the list after every topic.
  - "Check N answers" can be pressed with only some questions answered, and the score is not saved or shown on the chapter list, so the student can't see which topics they have finished.
- **Fix:**
  - UX-034.
  - Add mock handlers for the three endpoints so the pages can be reviewed and tested.
  - Add "Next topic" and "Previous topic" at the bottom of the lesson.
  - Ask for confirmation when submitting with unanswered questions. Show a tick on topics whose quiz is passed.

**`/practice` Mixed practice** · `screens/P10-practice.png`
- **Problems:**
  - UX-025: every wrong fill-in-the-blank answer says "Think of the A in ACID"; the lesson link is always "Access modifiers".
  - The fill-in check is an exact match, so a trailing full stop or a plural marks a right answer wrong.
  - ARCH-001 (preview data in real mode).
  - The lead says "Options are shuffled for each user". That is an implementation detail, not a benefit.
  - The timer has no stated purpose or limit.
- **Fix:**
  - UX-025.
  - Normalise fill-in answers (trim punctuation, accept listed synonyms).
  - Rewrite the lead to say what the student gets.
  - Label the timer ("Time on this set"), or remove it.

**`/tracks` Tracks** · `laptop/`
- **Problems:** UX-020 (bubble cloud); UX-036 (company modal).
- **Fix:** see UX-020 and UX-036.

**`/tracks?company=&role=` Role page** · `screens/M27-role-page.png`
- **Works:** clear five-stage process; tips; honest "not affiliated" footnote; the ATS check runs locally.
- **Problems:**
  - UX-032: the ATS check accepts only `.txt` files.
  - "Take a timed mock in this format" opens the preview-data assessment (BUG-020, ARCH-001).
  - The page is about 3,000 px long. The stage chips at the top are anchor links, but nothing leads back up once the student is deep in stage 4 or 5.
- **Fix:**
  - UX-032.
  - Add a small sticky stage strip or "Back to top" link once the chips scroll out of view.
  - Hide "Take a timed mock" until the assessment uses real data.

**`/tracks/:id` Track** · `screens/P19-track.png`
- **Works:** test format list; topics against targets.
- **Problems:**
  - UX-003 / ARCH-001: "You are ready 88%" comes from preview data in real mode. Showing a made-up readiness score is the most damaging fake number in the app.
  - The page shows the raw formula "readiness = Σ weight × min(1, value ÷ target)".
  - "Practise sections" goes to the generic `/practice`.
  - "Past attempts" rows cannot be opened.
- **Fix:**
  - Hide the readiness ring until it is computed from real data.
  - Replace the formula with one plain sentence ("Readiness mixes your coding rating (40%), topic coverage (30%), aptitude (20%) and verbal (10%)").
  - Link each test-format row to the matching practice set.

**`/tracks/:id/assessment` Assessment** · `screens/M25-assess-finish.png`
- **Problems:**
  - BUG-020, UX-019, UX-005.
  - In real mode, questions show template text ("Quantitative question 1: sample prompt generated per user from a template").
  - UX-026: the "Assessment complete" modal always suggests "Practise Verbal".
- **Fix:**
  - Hide the assessment entry points until real questions exist (ARCH-001).
  - UX-026.

**`/rankings` Rankings** · `screens/M34-rankings-full.png`
- **Problems:**
  - UX-004 ("Strict mode earns more"); UI-004.
  - CLS 0.13 at 1366×768 (above the 0.1 target).
- **Fix:** reserve the table height while rankings load (skeleton rows of fixed height).

**`/profile` Profile** · `screens/P12-profile-full.png`
- **Problems:** UX-037 (empty GitHub card first; badges without criteria; duplicate Share); BUG-013; UI-001 (gradient share cards).
- **GitHub panels** (`GithubProfilePanel.jsx`, `GithubProjectsPanel.jsx`): only the "not connected" state was seen (`P12`); the connected state was reviewed in code only.
  - The "Add project" form is inline in the card and asks for screenshot URLs typed by hand, one per line. Students rarely have screenshots hosted at a URL.
  - Removing a project uses a native `window.confirm` (UX-029).
  - Links run through `safeHttpUrl` in some places but not all (SEC-003).
- **Fix:** see UX-037 and BUG-013. For the projects form, allow image upload (or drop screenshots), and use the app `Modal` for removal.

**`/settings` Settings** · `screens2/SE1-settings-full.png`, `screens/M33-settings-dirty.png`, `M22`
- **Problems:** UX-021, UX-015, UX-011, plus these, by section:
  - **Account:** clear. The disabled "Save changes" gives no reason it is disabled (nothing changed yet).
  - **College and location:** a separate "Save" with a different label from Account's "Save changes". "Country" is empty with no placeholder, while "State" has one. Nothing says which leaderboard each field feeds.
  - **Connected accounts:** GitHub has "Connect GitHub", but Google only says "Use 'Continue with Google' on the sign-in page", so the two providers work differently. The help text mentions an "Update GitHub access" button that does not appear until GitHub is connected.
  - **Password and sessions:** "Change password" (`SettingsPage.jsx:154`, rendered for every account) is shown to users who signed up with Google or GitHub and have no password. "Sign out of all devices" sits next to the password fields as if it were part of the form.
  - **Appearance:** clear. "Themes in the Store" is a useful link.
  - **Your account:** Delete is a solid red button and Log out a small outline button on the far right (UX-021).
  - Three different save buttons on one page, with no unsaved-changes warning if the user leaves (UX-019).
- **Fix:**
  - Use the same "Save" label in every section. Show "Saved" briefly after each save. Warn on leaving with unsaved changes.
  - Add a "Country" placeholder, and one line under the section naming the leaderboards it feeds.
  - Connected accounts: give Google a "Connect" button like GitHub's, or explain why it is sign-in only. Show the GitHub scope text only after it is connected.
  - Hide "Change password" for accounts without a password; show "Set a password" instead, if the backend supports it.
  - Move "Sign out of all devices" next to Log out in "Your account".

**`/store` Store** · `screens/M24-store-preview.png`
- **Works:** "Score is never spent, and money never buys score" is a strong trust line; the preview banner has "Stop preview".
- **Problems:**
  - PERF-005, BUG-006.
  - The "Coin packs" tab is empty in real mode (BUG-003).
  - The "Score (not spendable)" card takes a third of the header to say what cannot be done.
- **Tabs** (`screens2/S1`–`S5`):
  - **Themes and Editor looks:** clear previews, owned state and price.
  - **Avatars** (`S2`): each avatar is the first letter of the avatar's name on a gradient ("C" for Comet). The card does not show how the avatar will look next to the user's own name, or whether it replaces their initials. The gradients are the colour noise described in UI-001.
  - **Dry runs:** sells dry-run credits for a feature that shows a canned trace in real mode (UX-001).
  - **Coin packs:** empty in real mode (BUG-003).
  - **History** (`S5`): clear ledger with running balance, and "Every change is a ledger entry". Rows do not link to what they describe (a question or an avatar).
- **Fix:**
  - Hide the Coin packs tab while `coinPacks` is empty.
  - Avatars: preview with the user's own initials or name, or sell avatar styles (colour or shape) rather than letters.
  - Hide Dry run credits until UX-001 is fixed.
  - Replace the score card with "How to earn coins" (daily login, daily question), linked to `/today`.

**`/store/checkout` Checkout** · `screens/P15-checkout.png`
- **Works:** clear order summary; honest "Test mode" banner.
- **Problems:**
  - BUG-003: the page is reachable only by direct URL in real mode.
  - "+10% bonus" does not say how many coins the bonus is.
  - The "Receipt" buttons in Purchase history are not checked against a real receipt endpoint (NV).
- **Fix:**
  - Show the bonus as a coin amount ("+120 bonus coins").
  - Hide the Receipt button until the endpoint exists.

### 7.3 Modals and blocking dialogs (26 live, 1 dead, 2 native)

**Global**

| Modal | Evidence | Problems | Fix |
|---|---|---|---|
| **Ananya AI** (`components/ai/AnanyaWidget.jsx`) | `screens/M31-ananya-solve.png` | UX-005 (floating button covers the editor and toasts; shown in strict mode and the assessment). The name "Ananya" is never explained, and "daily recommendation" competes with the "daily question", so users can't tell which one counts for the streak. The button uses `bg-grad` (UI-001). | Rename the action to "Suggest a problem", and add one line: "This does not replace today's question." Dock it as a Today card and a Solve tab instead of a floating button (UX-005). |
| **Global search** (top bar, not a modal) | `screens/M28-search.png` | UX-035 | See UX-035. |
| **Toasts** (`components/ui/Toast.jsx:18`) | code | Rendered at `bottom-5 right-5`, the same corner as the Ananya button, so the two overlap. Announced politely (A11Y-003). | Move toasts to top-center (§8.5); give errors `role="alert"`. |
| **Intro splash** (`features/landing/IntroSplash.jsx`) | code | See the Landing entry in §7.1. | Once per browser, at most 1.5 s. |

**Top-bar stat details** (`components/modals/StatDetailsModal.jsx`)

| Modal | Evidence | Problems | Fix |
|---|---|---|---|
| **Score** | `screens/M10-stat-score.png` | Shows a developer formula in mock mode (real mode: "Easy 10 · Medium 25 · Hard 50"). Shows a "Strict share" that the server cannot track (UX-004). The "Score history" button opens `/profile`, which has no score history, only a rating chart. | Remove "Strict share". Rename the button "Rating chart", or build a real score history. |
| **Tier** | `screens/M11-stat-tier.png` | Tall content with a hidden scrollbar, cut off at the bottom (UI-003). | UI-003; limit the list to the current tier, the next tier, and "see all tiers". |
| **Coins** | `screens/M12-stat-coins.png` | "Full history" goes to `/store?tab=history`, which needs real purchase data (BUG-003). | Keep, once history is real. |
| **Streak** | `screens/M13-stat-streak.png` | UX-030: the footer is always "Do today's question" (`StatDetailsModal.jsx:97`), even when the daily is done. The freezes card shows 0 in real mode with no way to get freezes. | UX-030. |

**Today**

| Modal | Evidence | Problems | Fix |
|---|---|---|---|
| **Your levels** (`components/modals/LevelPickerModal.jsx`) | `screens/M14-levels.png` | BUG-010: saves on every click, so fast clicks race. No undo and no "Done" button: the copy says "Changes save on every click", but there is no confirmation that anything saved. The list runs past the fold at 1366×768 with the scrollbar hidden (UI-003). "Start from scratch" resets only Arrays and Strings and leaves the other 10 topics unchanged, which the copy does not say. | Keep changes locally and save once with a "Save levels" button, showing a success toast. Make "Start from scratch" set every topic to Easy, or say exactly what it changes. Show the scrollbar. |

**Solve**

| Modal | Evidence | Problems | Fix |
|---|---|---|---|
| **Hint reveal confirm** | `screens/M16-hint-confirm.png` | Clear and honest. In real mode it can never open, because Hints are empty (UX-018). The cost "−1.3 pts" is a decimal on a 25-point problem, which looks odd. | Round the cost to whole points, or show it as a percentage ("−5% of max"). |
| **Switch to strict** (`SolvePage.jsx:273`) | `screens/M18-strict-switch.png` | Promises "Clean solves are verified on your profile" and "1.5×", which the server does not enforce (UX-004). | Change the copy per UX-004. |
| **Keyboard shortcuts** (`SolvePage.jsx:278`) | `screens/M17-shortcuts.png` | Clear and short. The hotkey hook accepts ⌘ as well as Ctrl (`hooks/index.js:60`), but the dialog and button tooltips always say "Ctrl", so Mac users are told the wrong key. The list leaves out the editor's own shortcuts (find, comment line). | Keep the bindings (they match what students know from other judges). Show ⌘ in labels on macOS. Add the 3 most useful editor shortcuts. |
| **Result drawer** (overlay) | `screens2/D2-drawer-submit.png` (open), `laptop/` | UX-010 (takes the editor's height at 1280×720); UX-008 (guests are redirected away). Clear tier bars and "first failing case". "0 of 0 tests passed" can contradict the tier bars, and a malformed run response crashes the page (see the Solve entry in §7.2). | See UX-010, UX-008 and the Solve entry. |
| **Report a problem** (`ProblemPage.jsx:30`) | code | Dead code: never reachable (UX-018). | Move it to the Solve overflow menu. |

**Strict mode** (`features/strict-mode/StrictSolvePage.jsx`)

| Dialog | Evidence | Problems | Fix |
|---|---|---|---|
| **Before your first strict attempt** (consent, line 22) | `real/`, code | It cannot be dismissed (`dismissable={false}`), which is right. "Use relaxed instead" returns to `/problems/:id`, which redirects to Solve; fine. The rules list promises a coin unlock and an accommodation setting that does not exist (UX-004). | Remove the accommodation line until Settings has it. |
| **Enter fullscreen to start** (line 160) | `screens/M29-strict-consent.png` | Says "The timer is already running on the server": the student is already losing time before they have seen the question. "My browser cannot go fullscreen" is a text link with no explanation of the consequence. | Start the timer when fullscreen is entered, not when the page opens. Or say "Your timer starts when you enter fullscreen". Explain the fallback: "You can continue without fullscreen; leaving the tab still counts." |
| **Paste blocked** (line 166) | code | Clear, and says nothing else happens. | Keep. |
| **You were away for N seconds** (warned) | code | Clear warning. BUG-004: in fallback mode the away banner never stops. | See BUG-004. |
| **This question is locked** (line 178) | code | "Unlocking costs a heavy coin price" is vague; the exact cost is only on the button. When coins are short, the button is disabled with no explanation of how many more are needed. | Say, for example, "Unlock for N coins (you have M; K more needed)", and link to how to earn coins. |
| **Verdict · bonus pending** | code | Unreachable in real mode today (`integrity: null`, UX-026). "This is not an accusation" is good tone. "Later" goes to the result page, and there is no way back to the quick check from there. | Add "Take the quick check" on the result page while the bonus is pending. |
| **Quick check · about 1 minute** (line 194) | code | UX-026: always shows the same line of code (`while a[mx[0]] - a[mn[0]] > k:`) from one problem, whatever the user wrote. It cannot be dismissed and has no "skip". | See UX-026. |
| **Verdict (verified)** | code | Clear. "See result" passes the submission through navigation state; the page also falls back to the local attempt log (UX-033). | Keep. |

**Profile, Settings, Store, Checkout**

| Modal | Evidence | Problems | Fix |
|---|---|---|---|
| **Level details** (`ProfilePage.jsx:171`) | `screens/M21-level-details.png` | Good table. "Change levels" goes to `/today`, and the user then has to find "Your levels" there. "Rating 800 · Not started" is the default value but reads like a real rating. | Open the Your levels modal directly. Show "—" for the rating of topics not started. |
| **Delete your account?** (`SettingsPage.jsx:40`) | `screens/M22-delete-account.png` | Good: password plus typing "DELETE", and the button stays disabled until both are filled. For OAuth users, the hint "Leave empty if you signed up with Google or GitHub… within the last 15 minutes" is shown under a field labelled "Your password". It is not explained what happens after 15 minutes. | For users without a password, hide the field and show "Sign in again with Google to confirm", with a button that re-authenticates. Show a final toast or page that confirms the deletion. |
| **Buy theme?** (Store) | `screens/M23-store-buy.png` | Clear price and balance. When coins are short, "Earn more by solving" is plain text, not a link. The disabled "Buy with coins" button stays in place. | Make "Earn more" a link to `/today`. Replace the disabled button with "You need K more coins". |
| **Theme preview** (Store banner) | `screens/M24-store-preview.png` | Clear, with "Stop preview". The preview applies to the whole page, including stat cards, so it is hard to tell which part is the theme. | Keep. Optionally preview inside the card only. |
| **Payment successful / Waiting / Failed** (`CheckoutPage.jsx:74-76`) | code | Good copy ("you will not be charged twice", "Nothing was charged"). "Waiting for confirmation" only has Close and does not refresh the status. | Poll the payment status while the modal is open, and switch to Successful automatically. |

**Assessment and Tracks**

| Modal | Evidence | Problems | Fix |
|---|---|---|---|
| **Finish the assessment?** (`AssessmentPage.jsx:68`) | `screens/M25-assess-finish.png` | Clear count of unanswered questions. It does not say which sections are unanswered or how much time is left. | Add "Time left 62:10 · Unanswered: Verbal 15, Coding 2". |
| **Assessment complete** (line 74) | code | UX-026: the button is always "Practise Verbal". The modal cannot be dismissed (fine), but there is no "Review answers". | See UX-026. |
| **Company details** (`TracksPage.jsx`, CompanyModal) | `screens/M26-company-modal.png` | UX-036: the role list (the next step) is below the fold. | See UX-036. |

**Native dialogs**

| Dialog | Evidence | Problems | Fix |
|---|---|---|---|
| **Reset plan progress** (`PrepPages.jsx:241`) | code | Native `window.confirm`: unstyled, it blocks the page, and it looks like a browser warning (UX-029). | Use the app `Modal` with a danger button. |
| **Remove project** (`GithubProjectsPanel.jsx:133`) | code | Native `window.confirm`. | Use the app `Modal`. |

### 7.4 New findings from the screen-by-screen pass

### UX-025: Learning pages show hard-coded content that does not match the page
- **Severity:** High · **Status:** CR (`screens/P04-video.png`, `P06-algorithm.png`, `P10-practice.png`) and CS
- **Classification:** Confirmed (runtime)
- **Location:**
  - [VideoPage.jsx:27](../../src/features/learning/VideoPage.jsx#L27): visible text "Placeholder: the founder's video streams here from a signed URL."
  - [VideoPage.jsx:113](../../src/features/learning/VideoPage.jsx#L113): breadcrumb always "Sliding window"; lead "Made by the founder".
  - [VideoPage.jsx:118](../../src/features/learning/VideoPage.jsx#L118): "After this" always links Longest Calm Window.
  - [AlgorithmPage.jsx:67](../../src/features/learning/AlgorithmPage.jsx#L67): every algorithm links the binary-search video "Why halving works".
  - [PracticePage.jsx:19](../../src/features/learning/PracticePage.jsx#L19): in the fill-in-the-blank component (`Blank`), every wrong answer says "Not quite. Think of the A in ACID." The answer check is also an exact lower-case match (`v.trim().toLowerCase() === q.answerText`), so "Atomicity." with a full stop is marked wrong.
  - [PracticePage.jsx:60](../../src/features/learning/PracticePage.jsx#L60): the lesson link is always "Access modifiers".
- **Problem:**
  - A student watching a Graphs video sees "Library › Sliding window" and a placeholder sentence where the video should be.
  - On the Dijkstra page, the concept video is about binary search.
  - In Practice, a wrong fill-in-the-blank answer on any subject tells them to "think of the A in ACID".
- **Why it matters:** These are the moments when a student is trying to learn. Wrong breadcrumbs and wrong hints are worse than none: the student either doubts their own understanding, or concludes the content is not finished. Either way, they stop using the learning section.
- **Fix:**
  1. Take each value from the loaded item. These fields do not exist yet in the preview data and must be added to the data shape (and to the backend when the pages go real):
     - `v.topic` for the video breadcrumb and next problem;
     - `a.videoSlug` for the algorithm video, hiding the card when it is missing;
     - `q.hint` for a wrong fill-in answer, falling back to "Not quite. The answer is shown below." plus the answer;
     - `set.lessonSlug` for the practice lesson.
  2. When the video URL is missing, show "Video coming soon" with a link to the related problems, not the placeholder sentence.
  3. Replace "Made by the founder" with neutral copy.
  4. Search the code for other fixed slugs in learning pages: `grep -rn "to=\"/videos/\|to=\"/problems/[a-z]" src/features`.
- **Verification:** Open two different videos, two algorithms and two practice sets. The breadcrumb, video, hint and lesson differ, and each matches its page. No "Placeholder" text appears anywhere.

### UX-026: The strict quick check and the assessment result use fixed content
- **Severity:** Low · **Status:** CS
- **Classification:** Confirmed (static); latent in real mode
- **Location:**
  - [StrictSolvePage.jsx:194-198](../../src/features/strict-mode/StrictSolvePage.jsx#L194): `CodeView code="        while a[mx[0]] - a[mn[0]] > k:"`.
  - [AssessmentPage.jsx:74](../../src/features/tracks/AssessmentPage.jsx#L74): the footer button is always "Practise Verbal", linking to `/practice`.
  - [adapters.js:230](../../src/api/adapters.js#L230): `integrity: null`.
- **Problem:**
  - The quick check asks the student to "explain one line of your own code". The line shown is always the same line from the Longest Calm Window solution, whatever problem or language they used. The dialog cannot be dismissed and has no skip.
  - **In real mode this dialog is currently unreachable.** The adapter always sets `integrity: null`, so the "bonus pending" state never happens (see UX-004). It will appear as soon as the backend starts returning `pending`.
  - After any assessment, the result modal suggests practising Verbal, even when Verbal was the best section. The assessment itself still runs on preview data in real mode (ARCH-001).
- **Why it matters:** The quick check is presented as a fairness check. Asking a student to explain code they never wrote makes it look broken, or like an accusation. A recommendation that ignores the results tells the student the advice is not personal. Fix both before the features are wired up, not after students meet them.
- **Fix:**
  1. Quick check: take the line from the submitted code. Ideally the backend picks it and returns `{line, lineNo}` with the pending result. Show it with two lines of context above and below.
  2. Add "Skip; keep base points" so the dialog is not a trap.
  3. Assessment: pick the section with the lowest score from `res.sections`, and link to that section's practice ("Practise Logical reasoning").
- **Verification:**
  - With a stubbed `integrity: 'pending'` result in Python on a problem other than Longest Calm Window, the quick check shows a line from that submission.
  - With Verbal as the best section, the assessment button suggests the weakest section.

### UX-027: 9 of the 16 Library topics always say "being written", even when the topic has problems
- **Severity:** High · **Status:** CR (`screens2/T01-topic-hashing.png`, `screens2/T02-topic-sliding.png`) and CS
- **Classification:** Confirmed (runtime)
- **Location:**
  - [TopicPage.jsx:14-18](../../src/features/learning/TopicPage.jsx#L14): `const apiTopic = known ? known.api : cat?.name`, then `useProblems({ topic: apiTopic ?? \`__none__${slug}\` })`.
  - [config/index.js:149-164](../../src/config/index.js#L149): the 16 `CODING_TOPICS`. Only 7 have an `api` value (array, string, linked-list, stack-and-queue, tree, graph, dynamic-programming).
  - The topic empty state is at [TopicPage.jsx:98](../../src/features/learning/TopicPage.jsx#L98).
- **Problem:**
  - For a known topic, the code never falls back to the category name. When `known.api` is missing, it always asks for the topic `__none__<slug>`, gets nothing back, and shows "Problems for hashing are being written. This set is in review."
  - This affects **Beginner, Sorting, Hashing, Binary search, Recursion and backtracking, Bit manipulation, Greedy, Sliding window and two pointers, and Heaps**, in mock and in real mode alike.
  - Every one of them is linked from the Library roadmap and the footer (`/library/hashing`, `/library/sliding-window`, and so on). The Problems list has Hashing, Sliding window, Greedy, Bit manipulation, Heaps and Binary search problems (`screens/P21-guest-problems.png`).
  - Secondary: an unknown slug (`/library/arrays`, `screens/P03-topic.png`) renders a generic topic page saying "being written" and "Next topic: Beginner" (the topic's index is −1) instead of the 404 page.
- **Why it matters:** The Library roadmap is the guided learning path. More than half of its stops look unfinished, including core interview topics (Hashing, Sliding window, Binary search). The Problems list one click away has those problems, so the student concludes the product is inconsistent and stops following the path.
- **Fix:**
  1. Add an explicit `api` value to every `CODING_TOPICS` entry, matching the backend's category or topic names. Confirm the exact names against `GET /topics/categories`.
  2. Change the lookup to `known?.api ?? cat?.name`, so a missing mapping falls back to the category name instead of `__none__`.
  3. Add a unit test that fails if any `CODING_TOPICS` entry has no `api` value, or if a value is not among the categories in the mock data.
  4. If neither `known` nor `cat` matches the slug, render the 404 page. Hide "Next topic" when the index is −1.
  5. Only show "being written" when the API confirms 0 problems for a mapped topic.
- **Verification:**
  - `/library/hashing`, `/library/sliding-window` and `/library/greedy` list their problems in mock and real mode.
  - `/library/arrays` shows the 404 page.
  - The unit test passes.

### UX-028: The Today page is overloaded, repeats the top bar, and mislabels its links
- **Severity:** Medium · **Status:** CR (`screens/P01-today-full.png`)
- **Classification:** Confirmed (runtime)
- **Location:** [TodayPage.jsx](../../src/features/today/TodayPage.jsx) and its practice and stat cards
- **Problem:**
  - At 1366×768 the page is about 2,370 px tall, with 13 blocks.
  - Score, rating, coins and streak appear in the top bar and again in a card.
  - The daily card says "points" with no number (mock; check in real mode).
  - "Keep learning · Problems by topic" goes to `/library`, not to problems.
  - "Weak spots → Dashboard" goes to the preview-data `/revise`.
  - Copy says "Choose a mode and start", but "Open question" offers no mode choice.
  - The aptitude and verbal daily MCQs come from a small hard-coded bank. Answers are kept only in `localStorage`, and a failed check gives no feedback.
  - The "calibrating" banner links to the fake `/reveal` (UX-003).
- **Why it matters:** Today is the page a returning student lands on every day. If it takes scrolling and decoding to find the one thing to do, the daily habit — the product's retention loop — weakens.
- **Fix:**
  1. Above the fold, show only the daily question card and the week strip. Move the stats card out, because the top bar has it (and UX-022 slims the top bar).
  2. Collapse everything else into at most three sections: "Keep going" (stretch question, revise due), "Practise" (aptitude and verbal), and "Learn".
  3. Fix the link labels: "Problems by topic" → `/problems` with a topic filter; "Weak spots" → hidden until Revise is real.
  4. Remove "Choose a mode" copy, or add the mode choice to the open button.
  5. Show the correct answer after a wrong daily MCQ, and save MCQ results to the backend, or say "saved on this device".
- **Verification:**
  - At 1366×768, the daily question and its start button are visible without scrolling, and the page is at most 2 screens tall.
  - No number appears twice on screen.
  - Every link label matches where it goes.

### UX-029: Prep plans are mostly "Not added yet", their counts disagree, and progress lives only in the browser
- **Severity:** Medium · **Status:** CR (`mock2/M-prep-plan.png`) and CS; NV for the real-mode match with DB problems
- **Classification:** Confirmed (runtime)
- **Location:**
  - [PrepPages.jsx](../../src/features/prep/PrepPages.jsx): plan items; `window.confirm` at line 241.
  - Local progress storage in `lib/localData`.
- **Problem:**
  - On a plan page, most items are marked "Not added yet" ("0 of 39 questions are in the Calibr8 editor").
  - The header counts 67 items, but the text says 39 questions.
  - Ticks are saved only in this browser, and the page does not say so.
  - Reset uses the browser's native `confirm` box.
  - "Two Sum" shows as not added, although it exists in the real database (NV in real mode: the match may be by title).
- **Why it matters:** A student who picks a 4-week plan and finds most of it can't be solved here will leave for a site where it can. Progress that vanishes on another laptop feels like lost work.
- **Fix:**
  1. Match plan items to problems by slug from the API, not by a local list.
  2. Show plans only when most of their items are solvable, or order items so solvable ones come first, with a filter "Ready to solve".
  3. Use one count: "12 of 39 ready to solve · 5 done".
  4. Save progress to the backend, or say "Progress is saved on this device" next to the ticks.
  5. Replace `window.confirm` with the app `Modal`, both here and in `GithubProjectsPanel.jsx:133`.
- **Verification:**
  - A plan page shows one consistent count.
  - Problems that exist in the DB show as solvable.
  - Progress survives signing in on another browser, or the page says it won't.
  - No native dialogs remain (`grep -rn "window.confirm" src` returns nothing).

### UX-030: Stat modals end in actions that ignore the user's state
- **Severity:** Low · **Status:** CS ([StatDetailsModal.jsx:48,97](../../src/components/modals/StatDetailsModal.jsx#L97)); CR for the layout (`screens/M13-stat-streak.png`)
- **Classification:** Confirmed (static)
- **Location:** [StatDetailsModal.jsx](../../src/components/modals/StatDetailsModal.jsx)
- **Problem:**
  - The streak modal always ends with "Do today's question", even after the daily is done. It then takes the user to Today, where the daily is marked done.
  - The score modal's "Score history" opens the profile, which has a rating chart, not a score history.
  - The streak freezes card shows 0 in real mode, with no explanation of how to get freezes.
- **Why it matters:** These small mismatches teach users that buttons don't do what they say, so they stop exploring.
- **Fix:**
  1. Streak: when `daily.solved`, show "Take a stretch question" instead (the same as Today).
  2. Score: rename the button "Rating chart", or link to a real history.
  3. Freezes: hide the card when freezes are 0 and cannot be bought or earned, or explain how to earn one.
- **Verification:** With the daily solved, the streak modal's button does not mention today's question. Every modal button's label matches its destination.

### UX-031: The public profile jumps while loading (CLS 0.69) and mixes two layouts
- **Severity:** Medium · **Status:** CR (`screens/P13-public-profile.png`, `results.json` CLS 0.69)
- **Classification:** Confirmed (runtime)
- **Location:** `PublicProfilePage` in [ProfilePage.jsx:183](../../src/features/social/ProfilePage.jsx#L183), its route in `router.jsx:56`
- **Problem:**
  - The page shifts by more than half the viewport while it loads; Google's "good" threshold is 0.1.
  - When signed in, it shows the app top bar above the marketing footer and has no left rail, so it is neither the public site nor the app.
  - In mock mode, the heatmap says "780 solves" while the profile says 148 solved; check in real mode that both numbers come from the same source.
- **Why it matters:** The public profile is the page students share with recruiters and friends. It is the product's best free advertising. A page that jumps and looks unfinished undermines both the student and Calibr8.
- **Fix:**
  1. Render a skeleton with fixed heights for the header, stat cards and heatmap until the data arrives.
  2. Use one layout for public profiles: the marketing shell, with a "Back to app" link when signed in.
  3. Take the heatmap total and the solved count from the same field, or label them differently ("780 submissions" vs "148 problems solved").
  4. Also fix BUG-007 (fake user in real mode) first; it is the bigger problem.
- **Verification:**
  - CLS is under 0.1 on `/u/<handle>` at 1366×768 (re-run the CDP plan).
  - Signed in or out, the page has the same layout.

### UX-032: The ATS resume check accepts only .txt files
- **Severity:** Low · **Status:** CR (`screens/M27-role-page.png`) and CS
- **Classification:** Confirmed (runtime)
- **Location:** [TracksPage.jsx:328](../../src/features/tracks/TracksPage.jsx#L328) (the "load a .txt file" input) and `atsCheck` at line 336
- **Problem:** Almost every student's resume is a PDF or DOCX. The checker asks them to copy everything from the PDF and paste it, which often produces broken text that the checker then scores badly.
- **Why it matters:** The ATS check is a strong reason to come back to the role pages. Too much friction means it is used once, or never.
- **Fix:**
  1. Accept `.pdf`: extract text in the browser with `pdfjs-dist`, loaded lazily only when a PDF is chosen. Keep "nothing is uploaded".
  2. Accept `.docx` with a small client-side extractor (for example `mammoth`, also lazy-loaded), or say clearly that DOCX is not supported.
  3. After extraction, show the extracted text so the student can fix it before checking.
- **Verification:** Load a one-page PDF resume. The text appears in the box, the check runs, and no network request carries the file.

### UX-033: A result link only works in the browser where the problem was solved
- **Severity:** Low · **Status:** CS ([ResultPage.jsx:48,59](../../src/features/attempts/ResultPage.jsx#L48))
- **Classification:** Confirmed (static)
- **Location:** [ResultPage.jsx](../../src/features/attempts/ResultPage.jsx)
- **Problem:**
  - The page finds the submission from navigation state, or else from this browser's local attempt log: `state?.submission?.id ?? attemptLog.list(problemId)[0]?.id`. Reloading in the same browser therefore works.
  - But the URL has no submission id. Opening a result link on another device, in a browser with cleared storage, or from a link someone shared shows "No result yet. Submit a solution first."
  - The reflection on this page is saved only locally (ARCH-002).
- **Why it matters:** A student who switches from the lab PC to their laptop, or who shares a result link, is told they have no result. That is a small but visible break in "my progress is saved".
- **Fix:**
  1. Put the submission id in the URL (`/problems/:id/result?submission=<id>`), and fetch it when there is no state and no local log entry.
  2. With no id, fall back to the latest submission for this problem from the server, not only the local log.
  3. Save the reflection with the submission, or say "saved on this device".
- **Verification:** Submit in one browser, copy the result URL into another browser signed in as the same user, and the same result shows.

### UX-034: Error states show raw technical messages to students
- **Severity:** Medium · **Status:** CR (`screens/P09-study.png`, mock) and CS
- **Classification:** Confirmed (runtime)
- **Location:**
  - [components/ui/Feedback.jsx:42-49](../../src/components/ui/Feedback.jsx#L42): `ErrorState` shows `error.message` and the request id.
  - [api/client.js:63,76](../../src/api/client.js#L63): "Cannot reach the Calibr8 server. Check that the backend is running."
  - [api/client.js:29-30](../../src/api/client.js#L29): `friendlyMessage` returns the server's message first.
- **Problem:**
  - When something fails, the student reads developer text: "Check that the backend is running", "No mock for GET /study/subjects", or whatever the backend put in `message`.
  - The request id is shown with no explanation.
- **Why it matters:** A student can't act on "check the backend". It sounds like the product is broken for good, so they leave instead of retrying.
- **Fix:**
  1. Map error codes to student copy in one place (`friendlyMessage`):
     - `NETWORK_ERROR` → "We can't reach Calibr8 right now. Check your connection and try again."
     - 5xx → "Something went wrong on our side. Try again in a minute."
     - 404 → "This page doesn't exist anymore."
  2. Show the server's `message` only for 4xx validation errors that are written for users.
  3. Move the request id into a small "Details" disclosure, labelled "Error code (for support)".
  4. Always pass `onRetry` to `ErrorState` where a retry makes sense.
- **Verification:** Stop the network in DevTools and open three pages. None shows the words "backend", "mock" or "GET". Each offers "Try again".

### UX-035: Global search finds only problems, has no suggestions, and disappears below 1280 px
- **Severity:** Low · **Status:** CR (`screens/M28-search.png`) and CS
- **Classification:** Confirmed (runtime)
- **Location:** [AppShell.jsx:60-82](../../src/components/layout/AppShell.jsx#L60) (`GlobalSearch`)
- **Problem:**
  - The placeholder says "Search problems, topics…" and the label says "problems, topics and algorithms". On Enter, it only navigates to `/problems?q=`.
  - Typing shows no results or suggestions, so users don't know whether to press Enter.
  - The box is hidden below the `xl` breakpoint (`max-xl:hidden`, 1280 px). At 1280 px with browser zoom above 100%, or in a narrower window, it vanishes, while the `/` shortcut still points at it.
- **Why it matters:** Search is the escape hatch for the navigation problems in UX-015 and UX-016. When it only half works, users are stuck in the menus.
- **Fix:**
  1. Show a dropdown as the user types, grouped into Problems, Topics and Algorithms. Topics and algorithms come from static config (`CODING_TOPICS`, the algorithms list). Problems come from a small paged, debounced query (`/problems?q=…&limit=5`, 250 ms debounce, cancelled on each keystroke). Do **not** download the full catalogue for search; that is exactly what PERF-001 removes. Support arrow keys and Enter.
  2. Make the placeholder match what is searched.
  3. Below 1280 px, show a search icon button that opens the same search in a dialog. `/` opens it at any width.
- **Verification:**
  - Typing "window" shows matching problems and the Sliding window topic.
  - At 1200 px, `/` still opens search.

### UX-036: The company modal hides its main next step below the fold
- **Severity:** Low · **Status:** CR (`screens/M26-company-modal.png`)
- **Classification:** Confirmed (runtime)
- **Location:** CompanyModal in [TracksPage.jsx](../../src/features/tracks/TracksPage.jsx) (role links around line 190)
- **Problem:**
  - At 1366×768, the modal shows the company header, facts, hiring steps, pay and eligibility. The roles to choose from, which are the only way forward, are below the fold.
  - The modal scrollbar is hidden (UI-003), so nothing suggests more content.
- **Why it matters:** Users read the summary, see no action, and close the modal. The company → role → preparation path is the reason Tracks exists.
- **Fix:**
  1. Put "Choose a role" as a sticky footer of the modal (role buttons, or a select plus "Open role plan").
  2. Or move the role list directly under the header, above the hiring steps.
  3. Show the scrollbar (UI-003).
- **Verification:** At 1366×768, opening any company shows at least one role link without scrolling.

### UX-037: The profile page leads with an empty GitHub card, and badges don't say how to earn them
- **Severity:** Low · **Status:** CR (`screens/P12-profile-full.png`)
- **Classification:** Confirmed (runtime)
- **Location:** [ProfilePage.jsx](../../src/features/social/ProfilePage.jsx), `GithubProfilePanel.jsx`
- **Problem:**
  - The first card under the header is a large dashed "GitHub isn't connected yet" box. The student's own Calibr8 stats come after it.
  - "Share" appears in the header and again as a full "Share your progress" section at the bottom.
  - Locked badges (Sliding window 30, Explorer, College top 100) are greyed out, with no hint of what earns them.
  - "Level details" is a small text link under Strongest topics.
- **Why it matters:** The profile should show progress, which brings students back. Leading with an empty state for another service makes the page feel empty. Badges without criteria can't motivate anyone.
- **Fix:**
  1. Order the page: header → stats → rating chart → strongest topics and badges → activity → share → GitHub. Shrink the GitHub empty state to one row ("Connect GitHub to show your projects", plus a button).
  2. Make the header "Share" scroll to the share section, or remove one of the two.
  3. Add each badge's criteria as a tooltip and as visible text under a locked badge ("Solve 30 sliding window problems · 9/30").
  4. Make "Level details" a secondary button.
- **Verification:** At 1366×768, the first screen of the profile shows the student's stats. Each locked badge shows its requirement and progress.

### UI-005: Missing space under headings and intro text, a wrapping toolbar and mismatched button heights
- **Severity:** Low · **Status:** CR (`screens/M35-auth-login.png`, `M22-delete-account.png`, `M32-onboarding-full.png`, `P21-guest-problems.png`, `P15-checkout.png`)
- **Classification:** Confirmed (runtime)
- **Location:**
  - Auth: the lead "Your daily question is waiting." sits directly on the Google and GitHub buttons ([AuthPage.jsx](../../src/features/auth/AuthPage.jsx)).
  - Delete account modal: the description sits directly on the "Your password" label ([SettingsPage.jsx:40-43](../../src/features/social/SettingsPage.jsx#L40)).
  - Onboarding: "Choose your starting level" (`h2.mt-8`, no bottom margin) touches the level cards ([OnboardingPage.jsx:61](../../src/features/auth/OnboardingPage.jsx#L61)).
  - Problems: at 1366 px the toolbar wraps and leaves "Surprise me" alone on a second row.
  - Checkout: "Cancel" is the default size and "Pay ₹99" is `size="lg"`, so the two buttons in one row have different heights ([CheckoutPage.jsx:55](../../src/features/store/CheckoutPage.jsx#L55)).
- **Problem:** Text that touches the next control, and rows that wrap or misalign, make screens look unfinished. They appear on the first screens a new user meets (sign-up, onboarding, the problem list).
- **Why it matters:** These details are what make a product feel professional or not. They are cheap to fix, and they are on the first screens a new user sees.
- **Fix:**
  1. Give the Modal body and form stacks a consistent vertical rhythm (`flex flex-col gap-4` or `space-y-4`), instead of relying on each element's own margins.
  2. Give section headings (`h2`, `h3`) a default bottom margin in `index.css` (for example `margin-block-end: 12px`), or always pair them with `mb-3`.
  3. Problems toolbar: put "Surprise me" in the page header next to the title, or let the search field shrink (`min-w-0 flex-1`) so the row fits at 1280 px.
  4. Use the same button size for every button in a row (§8.5).
- **Verification:** At 1280×720 and 1366×768, no heading or paragraph touches the next control on Auth, Onboarding or any modal. The Problems toolbar is one row. Buttons in a row share a height.

### A11Y-004: Selected Easy, Medium and Hard pills fail contrast in the light theme
- **Severity:** Medium · **Status:** CR (`screens/M14-levels.png`) and CS
- **Classification:** Confirmed (runtime)
- **Location:** [Form.jsx:66](../../src/components/ui/Form.jsx#L66) (`levelOn`), with the light-theme `--easy`, `--medium` and `--hard` tokens in [index.css:128-130](../../src/styles/index.css#L128)
- **Problem:** The selected pill puts near-black text on the saturated difficulty colour. In the light theme the ratios are:
  - Easy: 3.72:1 (`#04140c` on `#0a7f45`)
  - Medium: 2.90:1 (`#1d1300` on `#8a5300`)
  - Hard: 3.37:1 (`#210207` on `#c4203f`)

  All three are below the 4.5:1 that WCAG AA requires for 13 px text. The dark theme passes (7.0–11.0:1). This control (`Segmented` with `tone="level"`) is used in the Your levels modal and in the per-topic level picker on onboarding (`OnboardingPage.jsx:81`).
- **Why it matters:** The selected state is the information on this control. Students on a bright laptop screen, or with low vision, can't easily read which level is chosen.
- **Fix:** In the light theme, use white text on the selected pill. White gives 5.08:1 on Easy, 6.33:1 on Medium and 5.79:1 on Hard. Or use the tinted background and coloured text already used by tags (`--success-bg` and the like). Set it per theme in `index.css` rather than hard-coding hex values in `Form.jsx`.
- **Verification:** In the light theme, every selected level pill measures at least 4.5:1 (DevTools contrast picker or axe).

---

## 8. Proposed design system (built on the existing tokens)

Goal: **calm, precise, trustworthy.** Keep the monochrome system already in `index.css`, and remove what fights it.

### 8.1 Colour
- **Surfaces (keep):** `--bg`, `--panel`, `--card`, `--card-2`, `--code`. Remove `--grad`, `--grad-soft`, `--heading-grad`, `--bg-glow-*` and `--shadow-glow-v` from component use.
- **Text:**
  - `--fg` for primary text.
  - `--muted` for secondary text (passes AA).
  - `--subtle` as corrected in A11Y-002, for metadata only and never for anything that must be read.
- **Accent:** `--accent` stays neutral (near-white on dark, near-black on light).
- **Colour carries meaning only** (UI-004):
  - **State:** `--success`, `--warn`, `--danger`.
  - **Difficulty:** `--easy`, `--medium`, `--hard`.
  - **Result tiers:** `--good`, `--better`, `--weak`.
  - **Rank tiers:** the 7 tier colours, only next to a tier name.
- **Brand moment:** if one hue is wanted, add a single `--brand` token and use it on at most one element per screen (for example the landing hero CTA). Never use it for glows.

### 8.2 Type
- Inter for the UI and JetBrains Mono for code, both already loaded. Self-host them (see SEC-005 and PERF-005).
- Scale with 4 sizes plus a display size:

  | Role | Size / line height | Weight |
  |---|---|---|
  | Caption | 12/16 | — |
  | Body | 14/20 | — |
  | Body-lg | 16/24 | — |
  | Title | 20/28 | 600 |
  | Display | 32/40 | 650 |

- No gradient text.
- Use tabular numbers for every stat, timer and score.
- Landing body copy uses at least 16 px.

### 8.3 Space, radius and elevation
- Spacing on a 4 px grid. Use 16 px card padding on laptop and 24 px for page sections.
- Radii:
  - 8 px for inputs and buttons
  - 12 px for cards
  - 16 px for modals
  - 999 px only for status tags and avatars, not buttons
- Elevation has 3 levels:
  - Flat: 1 px `--line` border
  - Raised: popover/menu, using `--shadow-pop-v`
  - Overlay: modal, with `--scrim`
- No backdrop blur except on the sticky top bar.

### 8.4 Layout and navigation
- **Left rail** (the only primary navigation): Today · Problems · Learn · Prepare · Rankings (UX-015, UX-016).
- **Top bar:** logo · search · streak chip · account menu (Profile, Settings, Store, Theme, Log out).
- **Solve page:** one 56 px header row replaces the top bar plus the problem bar (UX-010).
- **Focus layout** (logo plus one exit) for onboarding, strict mode and the assessment.

### 8.5 Components (rules)
- **Button:**
  - Variants: primary (solid `--accent`), secondary (border), ghost, danger.
  - One primary per view region.
  - Loading always disables the button (BUG-005).
  - Destructive actions are a danger link that opens a confirmation, never the most prominent button (UX-021).
- **Card:** flat, with a border, no shadow, and a title row at fixed height. Neutral icon tile.
- **Tag:** small, rectangular-rounded (6 px), state colour on a tinted background (`--success-bg` and the like).
- **Modal:** focus handling fixed (A11Y-001), a visible scrollbar, and an `Esc` hint.
- **Toast:** top-center, with `role="alert"` for errors, and never under a floating button.
- **Empty, error and loading states:** one shared component each.
  - Errors say what happened and offer "Try again" (`real/R12` is the model).
  - An empty section is either hidden or explains when content will arrive (UX-023).
- **Unsaved-work guard:** one shared hook (`useLeaveGuard`) used by Solve, Strict, Assessment and Settings (UX-019).

### 8.6 Solve page layout at 1280–1920 px
- Left: statement, hints and notes, at 40–45% width and resizable (it already is).
- Right: the editor, with a docked results panel that collapses to a header row until there is output.
- Run and Submit sit in the editor toolbar next to the language select, so they are next to the code.
- Show the timer and mode quietly in the header. In strict mode, show only what the server actually enforces (UX-004).
- Ananya becomes a tab in the left pane, not a floating button.

### 8.7 Motion
- Allowed motion:
  - 150–200 ms ease-out for state changes
  - nothing over 300 ms
  - no infinite animation except loading spinners (stop the Reveal confetti loop, UX-003)
- Respect `prefers-reduced-motion` everywhere, not only in the intro.

---

## 9. Suggested order of work (UI/UX only)

| Step | Work | Findings | Size |
|---|---|---|---|
| 1. Stop losing users (about 1 week) | Correct problem and starter on navigation; save guest code; guest banner and sign-in dialog; leave guard | BUG-001, BUG-019, BUG-008, UX-024, UX-008, UX-019 | S each |
| 1 (cont.) | Hide or label fake features; remove false strict claims | UX-001, UX-002, UX-003, UX-004 | S (short-term version) |
| 1 (cont.) | Hero CTA and closing CTA | UX-012 | S |
| 1 (cont.) | Hide empty Hints; make "Next problem" go to the next problem | UX-018, UX-017 | S |
| 1 (cont.) | Map every Library topic so none says "being written" | UX-027 | S |
| 1 (cont.) | Fix modal focus theft | A11Y-001 | S |
| 2. Make it easy to find your way (about 2 weeks) | One rail, account menu, Log out in 2 clicks | UX-015 | M |
| 2 (cont.) | Consolidate Practice, Learn and Prepare; remove duplicates | UX-016 | M |
| 2 (cont.) | Tracks as a searchable list; tidy Library | UX-020, UX-023 | S–M |
| 2 (cont.) | Top bar stats | UX-022 | S |
| 3. Make the core screen comfortable | Single Solve header and collapsible results; dock Ananya | UX-010, UX-005 | M |
| 3 (cont.) | Onboarding in a focus layout that ends in the first question; sign-up friction; Log in first for returning users | UX-006, UX-014, UX-007 | S–M |
| 4. Make it look like one calm product | Apply §8: remove glows and colour noise, flat cards, fix contrast, modal scrollbar, toast role | UI-001, UI-004, UI-002, A11Y-002, UI-003, A11Y-003, UI-005, A11Y-004 | M |
| 4 (cont.) | Shorter landing; one theme from landing to app | UX-013, UX-009 | M |
| 4 (cont.) | Settings layout; privacy text | UX-021, UX-011 | S |
| 5. Screen-by-screen fixes (§7) | Remove hard-coded learning content and fixed quick-check line; real error copy; result links work across devices | UX-025, UX-026, UX-034, UX-033 | S–M |
| 5 (cont.) | Map all Library topics (UX-027 is High: do it in step 1); slim Today; prep plan counts and storage; public profile CLS and layout | UX-028, UX-027, UX-029, UX-031 | M |
| 5 (cont.) | Search suggestions; company modal CTA; profile order and badge criteria; ATS PDF; stat modal buttons | UX-035, UX-036, UX-037, UX-032, UX-030 | S each |
| 5 (cont.) | Small per-page and per-modal fixes without IDs | §7.1–§7.3 | S each |

**After each step**, re-run the laptop screenshot sweep at the four sizes in `screenshots/laptop/`, and compare.
